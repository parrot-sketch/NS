
## 7. Compute Stack (Phase 2 progress)
- **ECR repositories**: `parrot-backend` and `parrot-frontend` created with scan-on-push enabled and lifecycle policies retaining the latest 10 images. CI will push tagged images here.
- **Application Load Balancer**: `parrot-dev-alb` in the public subnets terminates HTTP traffic (port 80) and forwards to a target group on port 3001. Security group restricts inbound to HTTP only.
- **ECS backend service**: Fargate service (`parrot-dev-backend`) runs in the public subnets with public IPs (until a NAT gateway is introduced). Desired count is 0 by default so tasks won’t fail until images are published. ALB target group uses `/health` for checks.
- **Secrets & env wiring**: Task definition injects `DB_SECRET_ARN` as an environment variable, and the task execution role has `secretsmanager:GetSecretValue` permissions scoped to the generated secret (`db_credentials_secret_arn`). When the container boots it can call Secrets Manager to fetch credentials.
- **Logging**: Each container writes to its own CloudWatch Logs group (`/aws/ecs/parrot-dev-backend`). Execute-command is enabled for future debugging.

Next up: add the frontend service + TLS termination, and wire CI/CD to push images and trigger ECS deploys.
