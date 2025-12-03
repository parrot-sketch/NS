   #!/usr/bin/env bash
   set -euo pipefail

   AWS_REGION="us-east-1"
   STATE_BUCKET="parrot-infra-terraform-state"
   LOCK_TABLE="parrot-terraform-locks"

   aws s3api create-bucket \
     --bucket "${STATE_BUCKET}" \
     --region "${AWS_REGION}" \
     --create-bucket-configuration LocationConstraint="${AWS_REGION}"

   aws s3api put-bucket-encryption \
     --bucket "${STATE_BUCKET}" \
     --server-side-encryption-configuration '{
       "Rules": [{
         "ApplyServerSideEncryptionByDefault": {"SSEAlgorithm": "AES256"}
       }]
     }'

   aws s3api put-bucket-versioning \
     --bucket "${STATE_BUCKET}" \
     --versioning-configuration Status=Enabled

   aws s3api put-public-access-block \
     --bucket "${STATE_BUCKET}" \
     --public-access-block-configuration '{
       "BlockPublicAcls": true,
       "IgnorePublicAcls": true,
       "BlockPublicPolicy": true,
       "RestrictPublicBuckets": true
     }'

   aws dynamodb create-table \
     --table-name "${LOCK_TABLE}" \
     --attribute-definitions AttributeName=LockID,AttributeType=S \
     --key-schema AttributeName=LockID,KeyType=HASH \
     --billing-mode PAY_PER_REQUEST \
     --region "${AWS_REGION}"

   echo "Terraform backend ready."
   EOF

   chmod +x scripts/setup-terraform-backend.sh
   ./scripts/setup-terraform-backend.sh
   ```

2. **Initialize Terraform**:
   ```bash
   cd infra/terraform/environments/dev
   terraform init
   terraform plan
   ```

That will stand up the remote state bucket/table and bring the `dev` network stack online. Once that’s applied, we can add RDS/Redis/ECS modules in the same environment. Let me know once the backend script runs and we’ll go to the next layer.
