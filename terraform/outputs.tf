output "vpc_id" {
  description = "VPC ID created for VyaparVoice"
  value       = module.vpc.vpc_id
}

output "s3_media_bucket" {
  description = "S3 Bucket for media & UPI proofs"
  value       = aws_s3_bucket.media.bucket
}

output "sqs_events_queue_url" {
  description = "SQS Queue URL for order/bill events"
  value       = aws_sqs_queue.events.url
}

output "sns_alerts_topic_arn" {
  description = "SNS Topic ARN for store alerts"
  value       = aws_sns_topic.alerts.arn
}

output "app_aws_access_key_id" {
  description = "Access key ID for VyaparVoice app IAM user"
  value       = aws_iam_access_key.app_user.id
}

output "app_aws_secret_access_key" {
  description = "Secret access key for VyaparVoice app IAM user"
  value       = aws_iam_access_key.app_user.secret
  sensitive   = true
}
