import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { ProductLookupDto } from '../../presentation/dtos/product-lookup.dto';
import { ProductLookupResponseDto } from '../../presentation/dtos/product-response.dto';
import { CreateProductDto } from '../../presentation/dtos/product/create-product.dto';
import { UpdateProductDto } from '../../presentation/dtos/product/update-product.dto';
import { ProductQueryDto } from '../../presentation/dtos/product/product-query.dto';
import {
  ProductResponseDto,
  ProductListResponseDto,
} from '../../presentation/dtos/product/product-response.dto';
import { StockService } from '../../../inventory/application/services/stock.service';
import { Prisma, ProductCategory, TransactionType } from '@prisma/client';

@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stockService: StockService,
  ) {}

  async lookupProduct(dto: ProductLookupDto): Promise<ProductLookupResponseDto> {
    const identifiers = [dto.gtin, dto.ndc, dto.udi].filter(Boolean);
    if (identifiers.length === 0) {
      throw new BadRequestException('Provide at least one identifier: gtin, ndc, or udi');
    }

    const product = await this.prisma.product.findFirst({
      where: {
        OR: [
          dto.gtin ? { gtin: dto.gtin } : undefined,
          dto.ndc ? { ndc: dto.ndc } : undefined,
          dto.udi ? { udi: dto.udi } : undefined,
        ].filter(Boolean) as any,
      },
      include: {
        brand: {
          select: { id: true, name: true },
        },
        manufacturerRelation: {
          select: { id: true, name: true },
        },
        categoryRelation: {
          select: { id: true, name: true },
        },
        unitOfMeasure: {
          select: { id: true, name: true, code: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('No product found for the provided identifier(s)');
    }

    return this.mapToResponse(product);
  }

  /**
   * Generate a unique SKU based on category
   */
  private async generateSku(category: ProductCategory): Promise<string> {
    // Get category prefix
    const categoryPrefix = this.getCategoryPrefix(category);

    // Find the highest sequence number for this category
    const lastProduct = await this.prisma.product.findFirst({
      where: {
        sku: {
          startsWith: `${categoryPrefix}-`,
        },
      },
      orderBy: {
        sku: 'desc',
      },
    });

    let sequence = 1;
    if (lastProduct && lastProduct.sku) {
      // Extract sequence number from last SKU (e.g., "MED-001" -> 1)
      const match = lastProduct.sku.match(/-(\d+)$/);
      if (match) {
        sequence = parseInt(match[1], 10) + 1;
      }
    }

    // Format: CATEGORY-001, CATEGORY-002, etc.
    const sku = `${categoryPrefix}-${String(sequence).padStart(3, '0')}`;

    // Check if this SKU already exists (race condition protection)
    const existing = await this.prisma.product.findUnique({
      where: { sku },
    });

    if (existing) {
      // If exists, try next number
      return `${categoryPrefix}-${String(sequence + 1).padStart(3, '0')}`;
    }

    return sku;
  }

  /**
   * Get category prefix for SKU generation
   */
  private getCategoryPrefix(category: ProductCategory): string {
    const prefixMap: Record<ProductCategory, string> = {
      MEDICATION: 'MED',
      MEDICAL_DEVICE: 'DEV',
      CONSUMABLE: 'CONS',
      EQUIPMENT: 'EQUIP',
      SUPPLY: 'SUP',
      OTHER: 'PROD',
    };

    return prefixMap[category] || 'PROD';
  }

  /**
   * Create a new product
   */
  async create(dto: CreateProductDto, userId: string): Promise<ProductResponseDto> {
    // Auto-generate SKU if not provided
    let sku = dto.sku;
    if (!sku) {
      sku = await this.generateSku(dto.category);
    }

    // Check if SKU already exists
    const existingSku = await this.prisma.product.findUnique({
      where: { sku },
    });
    if (existingSku) {
      throw new BadRequestException(`Product with SKU "${sku}" already exists`);
    }

    // Check unique identifiers
    if (dto.gtin) {
      const existingGtin = await this.prisma.product.findUnique({
        where: { gtin: dto.gtin },
      });
      if (existingGtin) {
        throw new BadRequestException(`Product with GTIN "${dto.gtin}" already exists`);
      }
    }

    if (dto.ndc) {
      const existingNdc = await this.prisma.product.findUnique({
        where: { ndc: dto.ndc },
      });
      if (existingNdc) {
        throw new BadRequestException(`Product with NDC "${dto.ndc}" already exists`);
      }
    }

    if (dto.udi) {
      const existingUdi = await this.prisma.product.findUnique({
        where: { udi: dto.udi },
      });
      if (existingUdi) {
        throw new BadRequestException(`Product with UDI "${dto.udi}" already exists`);
      }
    }

    // Validate accounts if provided
    if (dto.salesAccountId) {
      const salesAccount = await this.prisma.account.findUnique({
        where: { id: dto.salesAccountId },
      });
      if (!salesAccount) {
        throw new BadRequestException(`Sales account with ID "${dto.salesAccountId}" not found`);
      }
      if (salesAccount.type !== 'REVENUE') {
        throw new BadRequestException(
          `Sales account must be a REVENUE account, got ${salesAccount.type}`,
        );
      }
    }

    if (dto.purchaseAccountId) {
      const purchaseAccount = await this.prisma.account.findUnique({
        where: { id: dto.purchaseAccountId },
      });
      if (!purchaseAccount) {
        throw new BadRequestException(
          `Purchase account with ID "${dto.purchaseAccountId}" not found`,
        );
      }
      if (purchaseAccount.type !== 'EXPENSE') {
        throw new BadRequestException(
          `Purchase account must be an EXPENSE account, got ${purchaseAccount.type}`,
        );
      }
    }

    if (dto.inventoryAccountId) {
      const inventoryAccount = await this.prisma.account.findUnique({
        where: { id: dto.inventoryAccountId },
      });
      if (!inventoryAccount) {
        throw new BadRequestException(
          `Inventory account with ID "${dto.inventoryAccountId}" not found`,
        );
      }
      if (inventoryAccount.type !== 'ASSET') {
        throw new BadRequestException(
          `Inventory account must be an ASSET account, got ${inventoryAccount.type}`,
        );
      }
    }

    // Handle initial stock: create InventoryLocation if stockQuantity > 0
    let targetLocationId: string | null = null;
    if (dto.stockQuantity && dto.stockQuantity > 0 && (dto.trackInventory ?? true)) {
      // Determine target location
      if (dto.locationId) {
        // Validate provided location
        const location = await this.prisma.location.findUnique({
          where: { id: dto.locationId },
        });
        if (!location) {
          throw new BadRequestException(`Location with ID "${dto.locationId}" not found`);
        }
        if (!location.isActive) {
          throw new BadRequestException(`Location "${location.name}" is not active`);
        }
        targetLocationId = dto.locationId;
      } else {
        // Use default location
        const defaultLocation = await this.prisma.location.findFirst({
          where: { isDefault: true, isActive: true },
        });
        if (!defaultLocation) {
          throw new BadRequestException(
            'No default location found. Please create a location first or specify a locationId.',
          );
        }
        targetLocationId = defaultLocation.id;
      }
    }

    // Create product and inventory location in a transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku: sku, // Use auto-generated or provided SKU
          name: dto.name,
          description: dto.description,
          category: dto.category,
          unit: dto.unit,
          unitPrice: dto.unitPrice,
          stockQuantity: dto.stockQuantity ?? 0, // ⚠️ DEPRECATED: Kept for backward compatibility
          trackInventory: dto.trackInventory ?? true, // Default to true (most products need inventory tracking)
          costingMethod: dto.costingMethod ?? 'FEFO', // Default to FEFO (recommended for medical inventory)
          minStockLevel: dto.minStockLevel ?? 0,
          maxStockLevel: dto.maxStockLevel,
          expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
          batchNumber: dto.batchNumber,
          manufacturer: dto.manufacturer, // Legacy string field
          status: dto.status ?? 'ACTIVE',
          gtin: dto.gtin,
          ndc: dto.ndc,
          udi: dto.udi,
          serialNumber: dto.serialNumber,
          categoryId: dto.categoryId,
          brandId: dto.brandId,
          manufacturerId: dto.manufacturerId,
          unitOfMeasureId: dto.unitOfMeasureId,
          // Account IDs
          salesAccountId: dto.salesAccountId,
          purchaseAccountId: dto.purchaseAccountId,
          inventoryAccountId: dto.inventoryAccountId,
          createdById: userId,
        },
      });

      // Create InventoryLocation if stock quantity > 0
      if (targetLocationId && dto.stockQuantity && dto.stockQuantity > 0) {
        await tx.inventoryLocation.upsert({
          where: {
            productId_locationId: {
              productId: product.id,
              locationId: targetLocationId,
            },
          },
          create: {
            productId: product.id,
            locationId: targetLocationId,
            quantity: dto.stockQuantity,
            availableQuantity: dto.stockQuantity,
            reservedQuantity: 0,
            minStockLevel: dto.minStockLevel ?? null,
            maxStockLevel: dto.maxStockLevel ?? null,
          },
          update: {
            quantity: dto.stockQuantity,
            availableQuantity: dto.stockQuantity,
            minStockLevel: dto.minStockLevel ?? null,
            maxStockLevel: dto.maxStockLevel ?? null,
          },
        });

        // Create inventory transaction for audit trail
        await tx.inventoryTransaction.create({
          data: {
            productId: product.id,
            locationId: targetLocationId,
            type: TransactionType.INBOUND,
            quantity: dto.stockQuantity,
            reason: 'Initial stock from product creation',
            referenceId: product.id,
            performedById: userId,
          },
        });
      }

      return product;
    });

    return this.mapToProductResponse(result);
  }

  /**
   * Get all products with pagination and filtering
   */
  async findAll(query: ProductQueryDto): Promise<ProductListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    // Build search filter
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { sku: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // Apply category filters
    if (query.category) {
      where.category = query.category;
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    // Apply reference data filters
    if (query.brandId) {
      where.brandId = query.brandId;
    }

    if (query.manufacturerId) {
      where.manufacturerId = query.manufacturerId;
    }

    // Apply status filter
    if (query.status) {
      where.status = query.status;
    }

    // Filter by inventory stock status
    // This filtering is done at the database level for optimal performance
    if (query.hasStock !== undefined || query.locationId) {
      if (query.hasStock === true) {
        // Only products with stock (have InventoryLocation records with quantity > 0)
        if (query.locationId) {
          // Filter by specific location with stock
          where.inventoryLocations = {
            some: {
              locationId: query.locationId,
              quantity: { gt: 0 },
            },
          };
        } else {
          // Filter by any location with stock
          where.inventoryLocations = {
            some: {
              quantity: { gt: 0 },
            },
          };
        }
      } else if (query.hasStock === false) {
        // Only products without stock
        // Note: We use AND with existing where conditions to preserve search filters
        const stockFilter: Prisma.ProductWhereInput = {};
        
        if (query.locationId) {
          // Products without stock in specific location
          // Either no inventory record for this location, or quantity is 0 or less
          stockFilter.OR = [
            {
              inventoryLocations: {
                none: {
                  locationId: query.locationId,
                },
              },
            },
            {
              inventoryLocations: {
                some: {
                  locationId: query.locationId,
                  quantity: { lte: 0 },
                },
              },
            },
          ];
        } else {
          // Products without stock in any location
          // Either no inventory locations, or all locations have quantity <= 0
          stockFilter.OR = [
            {
              inventoryLocations: {
                none: {},
              },
            },
            {
              inventoryLocations: {
                every: {
                  quantity: { lte: 0 },
                },
              },
            },
          ];
        }
        
        // Combine with existing where conditions using AND
        // Ensure where.AND is an array before spreading
        const existingAnd = Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : [];
        where.AND = [...existingAnd, stockFilter];
      } else if (query.locationId) {
        // Only locationId provided (hasStock is undefined)
        // Show products that have inventory in this location (regardless of quantity)
        where.inventoryLocations = {
          some: {
            locationId: query.locationId,
          },
        };
      }
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.sortOrder ?? 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          brand: {
            select: { id: true, name: true, code: true },
          },
          manufacturerRelation: {
            select: { id: true, name: true, code: true },
          },
          categoryRelation: {
            select: { id: true, name: true, code: true },
          },
          unitOfMeasure: {
            select: { id: true, name: true, code: true, symbol: true },
          },
          salesAccount: {
            select: { id: true, code: true, name: true, type: true },
          },
          purchaseAccount: {
            select: { id: true, code: true, name: true, type: true },
          },
          inventoryAccount: {
            select: { id: true, code: true, name: true, type: true },
          },
          inventoryLocations: {
            include: {
              location: {
                select: { id: true, name: true, code: true },
              },
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: products.map((p) => this.mapToProductResponse(p)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get product by ID
   */
  async findOne(id: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        brand: {
          select: { id: true, name: true, code: true },
        },
        manufacturerRelation: {
          select: { id: true, name: true, code: true },
        },
        categoryRelation: {
          select: { id: true, name: true, code: true },
        },
        unitOfMeasure: {
          select: { id: true, name: true, code: true, symbol: true },
        },
        salesAccount: {
          select: { id: true, code: true, name: true, type: true },
        },
        purchaseAccount: {
          select: { id: true, code: true, name: true, type: true },
        },
        inventoryAccount: {
          select: { id: true, code: true, name: true, type: true },
        },
        inventoryLocations: {
          include: {
            location: {
              select: { id: true, name: true, code: true },
            },
          },
        },
        inventoryLots: {
          include: {
            location: {
              select: { id: true, name: true, code: true },
            },
          },
          orderBy: {
            expiryDate: 'asc', // Order by expiry date (FEFO - First Expiry First Out)
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }

    return this.mapToProductResponse(product);
  }

  /**
   * Update product
   */
  async update(id: string, dto: UpdateProductDto): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }

    // Check SKU uniqueness if being updated
    if (dto.sku && dto.sku !== product.sku) {
      const existingSku = await this.prisma.product.findUnique({
        where: { sku: dto.sku },
      });
      if (existingSku) {
        throw new BadRequestException(`Product with SKU "${dto.sku}" already exists`);
      }
    }

    // Check unique identifiers if being updated
    if (dto.gtin && dto.gtin !== product.gtin) {
      const existingGtin = await this.prisma.product.findUnique({
        where: { gtin: dto.gtin },
      });
      if (existingGtin) {
        throw new BadRequestException(`Product with GTIN "${dto.gtin}" already exists`);
      }
    }

    if (dto.ndc && dto.ndc !== product.ndc) {
      const existingNdc = await this.prisma.product.findUnique({
        where: { ndc: dto.ndc },
      });
      if (existingNdc) {
        throw new BadRequestException(`Product with NDC "${dto.ndc}" already exists`);
      }
    }

    if (dto.udi && dto.udi !== product.udi) {
      const existingUdi = await this.prisma.product.findUnique({
        where: { udi: dto.udi },
      });
      if (existingUdi) {
        throw new BadRequestException(`Product with UDI "${dto.udi}" already exists`);
      }
    }

    const updateData: Prisma.ProductUpdateInput = {};

    if (dto.sku !== undefined) updateData.sku = dto.sku;
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.category !== undefined) updateData.category = dto.category;
    if (dto.unit !== undefined) updateData.unit = dto.unit;
    if (dto.unitPrice !== undefined) updateData.unitPrice = dto.unitPrice;
    // Handle stock quantity update - will create/update InventoryLocation
    let targetLocationId: string | null = null;
    let stockQuantityChanged = false;
    let oldStockQuantity = product.stockQuantity;
    
    if (dto.stockQuantity !== undefined) {
      updateData.stockQuantity = dto.stockQuantity;
      stockQuantityChanged = dto.stockQuantity !== product.stockQuantity;
      
      // If stock quantity is being set and product tracks inventory, create/update InventoryLocation
      if (dto.stockQuantity > 0 && product.trackInventory) {
        if (dto.locationId) {
          // Validate provided location
          const location = await this.prisma.location.findUnique({
            where: { id: dto.locationId },
          });
          if (!location) {
            throw new BadRequestException(`Location with ID "${dto.locationId}" not found`);
          }
          if (!location.isActive) {
            throw new BadRequestException(`Location "${location.name}" is not active`);
          }
          targetLocationId = dto.locationId;
        } else {
          // Use default location
          const defaultLocation = await this.prisma.location.findFirst({
            where: { isDefault: true, isActive: true },
          });
          if (!defaultLocation) {
            throw new BadRequestException(
              'No default location found. Please create a location first or specify a locationId.',
            );
          }
          targetLocationId = defaultLocation.id;
        }
      }
    }
    if (dto.minStockLevel !== undefined) updateData.minStockLevel = dto.minStockLevel;
    if (dto.maxStockLevel !== undefined) updateData.maxStockLevel = dto.maxStockLevel;
    if (dto.expiryDate !== undefined)
      updateData.expiryDate = dto.expiryDate ? new Date(dto.expiryDate) : null;
    if (dto.batchNumber !== undefined) updateData.batchNumber = dto.batchNumber;
    if (dto.manufacturer !== undefined) updateData.manufacturer = dto.manufacturer;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.gtin !== undefined) updateData.gtin = dto.gtin;
    if (dto.ndc !== undefined) updateData.ndc = dto.ndc;
    if (dto.udi !== undefined) updateData.udi = dto.udi;
    if (dto.serialNumber !== undefined) updateData.serialNumber = dto.serialNumber;
    if (dto.categoryId !== undefined) {
      updateData.categoryRelation = dto.categoryId
        ? { connect: { id: dto.categoryId } }
        : { disconnect: true };
    }
    if (dto.brandId !== undefined) {
      updateData.brand = dto.brandId ? { connect: { id: dto.brandId } } : { disconnect: true };
    }
    if (dto.manufacturerId !== undefined) {
      updateData.manufacturerRelation = dto.manufacturerId
        ? { connect: { id: dto.manufacturerId } }
        : { disconnect: true };
    }
    if (dto.unitOfMeasureId !== undefined) {
      updateData.unitOfMeasure = dto.unitOfMeasureId
        ? { connect: { id: dto.unitOfMeasureId } }
        : { disconnect: true };
    }

    // Handle account IDs
    if (dto.salesAccountId !== undefined) {
      updateData.salesAccount = dto.salesAccountId
        ? { connect: { id: dto.salesAccountId } }
        : { disconnect: true };
    }
    if (dto.purchaseAccountId !== undefined) {
      updateData.purchaseAccount = dto.purchaseAccountId
        ? { connect: { id: dto.purchaseAccountId } }
        : { disconnect: true };
    }
    if (dto.inventoryAccountId !== undefined) {
      updateData.inventoryAccount = dto.inventoryAccountId
        ? { connect: { id: dto.inventoryAccountId } }
        : { disconnect: true };
    }

    // Update product and inventory location in a transaction
    const updatedProduct = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: updateData,
      include: {
        brand: {
          select: { id: true, name: true, code: true },
        },
        manufacturerRelation: {
          select: { id: true, name: true, code: true },
        },
        categoryRelation: {
          select: { id: true, name: true, code: true },
        },
        unitOfMeasure: {
          select: { id: true, name: true, code: true, symbol: true },
        },
        salesAccount: {
          select: { id: true, code: true, name: true, type: true },
        },
        purchaseAccount: {
          select: { id: true, code: true, name: true, type: true },
        },
        inventoryAccount: {
          select: { id: true, code: true, name: true, type: true },
        },
        inventoryLocations: {
          include: {
            location: {
              select: { id: true, name: true, code: true },
            },
          },
        },
      },
    });

      return updated;
    });

    // Update stock using StockService if stock quantity changed
    // StockService handles all stock operations, transactions, and validation
    if (targetLocationId && stockQuantityChanged && dto.stockQuantity !== undefined) {
      // Get current stock to determine quantityBefore
      const currentStock = await this.stockService.getStockAtLocation(id, targetLocationId);
      const quantityBefore = currentStock?.quantity || 0;

      // Adjust stock to target quantity using StockService
      await this.stockService.adjustStock(
        id,
        targetLocationId,
        dto.stockQuantity,
        {
          userId: '', // TODO: Add userId parameter to update method
          reason: dto.stockQuantity > quantityBefore
            ? 'Stock updated from product edit'
            : 'Stock reduced from product edit',
          referenceId: id,
          quantityBefore,
        },
      );
    }

    return this.mapToProductResponse(updatedProduct);
  }

  /**
   * Delete product
   */
  async remove(id: string): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }

    await this.prisma.product.delete({
      where: { id },
    });
  }

  private mapToResponse(product: any): ProductLookupResponseDto {
    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      description: product.description,
      gtin: product.gtin,
      ndc: product.ndc,
      udi: product.udi,
      serialNumber: product.serialNumber,
      batchNumber: product.batchNumber,
      unitPrice: product.unitPrice.toString(),
      stockQuantity: product.stockQuantity,
      minStockLevel: product.minStockLevel,
      maxStockLevel: product.maxStockLevel,
      expiryDate: product.expiryDate,
      status: product.status,
      brand: product.brand,
      manufacturer: product.manufacturerRelation,
      category: product.categoryRelation,
      unitOfMeasure: product.unitOfMeasure,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  private mapToProductResponse(product: any): ProductResponseDto {
    // Calculate inventory status from inventoryLocations
    let inventoryStatus = null;
    if (product.inventoryLocations && product.inventoryLocations.length > 0) {
      const totalQuantity = product.inventoryLocations.reduce(
        (sum: number, il: any) => sum + il.quantity,
        0,
      );
      const totalAvailable = product.inventoryLocations.reduce(
        (sum: number, il: any) => sum + il.availableQuantity,
        0,
      );
      const totalReserved = product.inventoryLocations.reduce(
        (sum: number, il: any) => sum + il.reservedQuantity,
        0,
      );

      // Group lots by location for easier frontend consumption
      const lotsByLocation = new Map<string, any[]>();
      if (product.inventoryLots && product.inventoryLots.length > 0) {
        product.inventoryLots.forEach((lot: any) => {
          const key = lot.locationId;
          if (!lotsByLocation.has(key)) {
            lotsByLocation.set(key, []);
          }
          lotsByLocation.get(key)!.push({
            id: lot.id,
            lotNumber: lot.lotNumber,
            quantity: lot.quantity,
            availableQuantity: lot.availableQuantity,
            reservedQuantity: lot.reservedQuantity,
            expiryDate: lot.expiryDate ? lot.expiryDate.toISOString().split('T')[0] : null,
            receivedDate: lot.receivedDate.toISOString().split('T')[0],
            receivedFrom: lot.receivedFrom,
            manufacturerLotNumber: lot.manufacturerLotNumber,
            serialNumbers: lot.serialNumbers,
            unitCost: Number(lot.unitCost),
            totalCost: Number(lot.totalCost),
          });
        });
      }

      inventoryStatus = {
        totalQuantity,
        totalAvailable,
        totalReserved,
        locations: product.inventoryLocations.map((il: any) => ({
          locationId: il.locationId,
          locationName: il.location?.name || 'Unknown',
          quantity: il.quantity,
          availableQuantity: il.availableQuantity,
          lots: lotsByLocation.get(il.locationId) || [], // Include lots for this location
        })),
      };
    }

    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      description: product.description,
      category: product.category,
      unit: product.unit,
      unitPrice: Number(product.unitPrice),
      stockQuantity: product.stockQuantity, // ⚠️ DEPRECATED
      trackInventory: product.trackInventory ?? true,
      inventoryStatus,
      minStockLevel: product.minStockLevel,
      maxStockLevel: product.maxStockLevel,
      expiryDate: product.expiryDate ? product.expiryDate.toISOString().split('T')[0] : null,
      batchNumber: product.batchNumber,
      status: product.status,
      gtin: product.gtin,
      ndc: product.ndc,
      udi: product.udi,
      serialNumber: product.serialNumber,
      createdById: product.createdById,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      brand: product.brand || null,
      manufacturer: product.manufacturerRelation || null, // Relation object
      categoryRelation: product.categoryRelation || null,
      unitOfMeasure: product.unitOfMeasure || null,
      salesAccount: product.salesAccount || null,
      purchaseAccount: product.purchaseAccount || null,
      inventoryAccount: product.inventoryAccount || null,
    };
  }
}
