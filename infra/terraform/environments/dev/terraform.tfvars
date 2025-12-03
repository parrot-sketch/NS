environment         = "dev"
aws_region          = "us-east-1"
backend_image_tag   = "20251203133044"
frontend_image_tag  = "20251203133044"
frontend_desired_count = 1
backend_desired_count  = 1
cors_origins        = ["https://bkgstock.com", "https://www.bkgstock.com", "http://localhost:3000"]
auth_only_mode      = false
