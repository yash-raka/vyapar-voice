resource "random_id" "suffix" {
  byte_length = 3
}

# S3 Bucket for Product Images, UPI Payment Proofs, and Thermal Receipts
resource "aws_s3_bucket" "media" {
  bucket        = "${var.project_name}-${var.environment}-media-${random_id.suffix.hex}"
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "media" {
  bucket                  = aws_s3_bucket.media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Dead Letter Queue for failed async order/bill events
resource "aws_sqs_queue" "events_dlq" {
  name                      = "${var.project_name}-${var.environment}-events-dlq"
  message_retention_seconds = 1209600 # 14 days
}

# Main SQS Queue for Order & Voice Bill async processing
resource "aws_sqs_queue" "events" {
  name                       = "${var.project_name}-${var.environment}-events"
  visibility_timeout_seconds = 60
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.events_dlq.arn
    maxReceiveCount     = 3
  })
}

# SNS Topic for Order & Low-Stock Alerts
resource "aws_sns_topic" "alerts" {
  name = "${var.project_name}-${var.environment}-alerts"
}
