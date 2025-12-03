import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ProductService } from '../../application/services/product.service';
import { ProductLookupDto } from '../dtos/product-lookup.dto';
import { ProductLookupResponseDto } from '../dtos/product-response.dto';
import { CreateProductDto } from '../dtos/product/create-product.dto';
import { UpdateProductDto } from '../dtos/product/update-product.dto';
import { ProductQueryDto } from '../dtos/product/product-query.dto';
import { ProductResponseDto, ProductListResponseDto } from '../dtos/product/product-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new product' })
  @ApiResponse({ status: 201, type: ProductResponseDto })
  async create(
    @Body() dto: CreateProductDto,
    @CurrentUser() currentUser: any,
  ): Promise<{ data: ProductResponseDto; message?: string; success: boolean }> {
    const userId = currentUser?.sub || currentUser?.id;
    const product = await this.productService.create(dto, userId);
    return {
      data: product,
      message: 'Product created successfully',
      success: true,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List products with pagination and filtering' })
  @ApiResponse({ status: 200, type: ProductListResponseDto })
  async findAll(@Query() query: ProductQueryDto): Promise<ProductListResponseDto> {
    return this.productService.findAll(query);
  }

  @Get('lookup')
  @ApiOperation({ summary: 'Lookup product by GTIN, NDC, or UDI' })
  @ApiResponse({ status: 200, type: ProductLookupResponseDto })
  async lookupProduct(@Query() query: ProductLookupDto): Promise<ProductLookupResponseDto> {
    return this.productService.lookupProduct(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product details' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async findOne(
    @Param('id') id: string,
  ): Promise<{ data: ProductResponseDto; message?: string; success: boolean }> {
    const product = await this.productService.findOne(id);
    return {
      data: product,
      success: true,
    };
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update product details' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<{ data: ProductResponseDto; message?: string; success: boolean }> {
    const product = await this.productService.update(id, dto);
    return {
      data: product,
      message: 'Product updated successfully',
      success: true,
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.productService.remove(id);
  }
}
