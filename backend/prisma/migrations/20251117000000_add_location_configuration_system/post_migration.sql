-- Seed default location templates

-- Standard Warehouse Template
INSERT INTO "location_templates" (
    "id", "name", "description", "location_type", 
    "default_name_prefix", "default_code_prefix", "default_description",
    "configuration", "include_address", "include_contact", 
    "include_temperature_control", "is_active", "is_system", 
    "created_at", "updated_at"
) VALUES (
    'template-warehouse-standard',
    'Standard Warehouse',
    'Template for standard warehouse locations',
    'WAREHOUSE',
    'Warehouse',
    'WH',
    'Standard warehouse storage location',
    '{"allowNegativeStock": false, "requireApprovalForAdjustments": false, "autoReorderEnabled": true, "requiresTemperatureControl": false, "reportingEnabled": true, "analyticsEnabled": true}'::jsonb,
    true,
    true,
    false,
    true,
    true,
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;

-- Pharmacy Template
INSERT INTO "location_templates" (
    "id", "name", "description", "location_type", 
    "default_name_prefix", "default_code_prefix", "default_description",
    "configuration", "include_address", "include_contact", 
    "include_temperature_control", "is_active", "is_system", 
    "created_at", "updated_at"
) VALUES (
    'template-pharmacy',
    'Pharmacy',
    'Template for pharmacy locations with temperature control',
    'PHARMACY',
    'Pharmacy',
    'PHARM',
    'Pharmacy storage location with temperature control',
    '{"allowNegativeStock": false, "requireApprovalForAdjustments": true, "autoReorderEnabled": true, "requiresTemperatureControl": true, "temperatureRangeMin": 2, "temperatureRangeMax": 8, "reportingEnabled": true, "analyticsEnabled": true}'::jsonb,
    true,
    true,
    true,
    true,
    true,
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;

-- Operating Room Template
INSERT INTO "location_templates" (
    "id", "name", "description", "location_type", 
    "default_name_prefix", "default_code_prefix", "default_description",
    "configuration", "include_address", "include_contact", 
    "include_temperature_control", "is_active", "is_system", 
    "created_at", "updated_at"
) VALUES (
    'template-operating-room',
    'Operating Room',
    'Template for operating room locations with strict access control',
    'OPERATING_ROOM',
    'Operating Room',
    'OR',
    'Operating room storage location',
    '{"allowNegativeStock": false, "requireApprovalForAdjustments": true, "autoReorderEnabled": false, "requiresAccessCode": true, "reportingEnabled": true, "analyticsEnabled": true}'::jsonb,
    true,
    true,
    false,
    true,
    true,
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;

-- Clinic Template
INSERT INTO "location_templates" (
    "id", "name", "description", "location_type", 
    "default_name_prefix", "default_code_prefix", "default_description",
    "configuration", "include_address", "include_contact", 
    "include_temperature_control", "is_active", "is_system", 
    "created_at", "updated_at"
) VALUES (
    'template-clinic',
    'Clinic',
    'Template for clinic locations',
    'CLINIC',
    'Clinic',
    'CLINIC',
    'Clinic storage location',
    '{"allowNegativeStock": false, "requireApprovalForAdjustments": false, "autoReorderEnabled": true, "requiresTemperatureControl": false, "reportingEnabled": true, "analyticsEnabled": true}'::jsonb,
    true,
    true,
    false,
    true,
    true,
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;

-- Storage Room Template
INSERT INTO "location_templates" (
    "id", "name", "description", "location_type", 
    "default_name_prefix", "default_code_prefix", "default_description",
    "configuration", "include_address", "include_contact", 
    "include_temperature_control", "is_active", "is_system", 
    "created_at", "updated_at"
) VALUES (
    'template-storage-room',
    'Storage Room',
    'Template for general storage room locations',
    'STORAGE_ROOM',
    'Storage Room',
    'STOR',
    'General storage room location',
    '{"allowNegativeStock": false, "requireApprovalForAdjustments": false, "autoReorderEnabled": false, "requiresTemperatureControl": false, "reportingEnabled": true, "analyticsEnabled": true}'::jsonb,
    true,
    true,
    false,
    true,
    true,
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;







