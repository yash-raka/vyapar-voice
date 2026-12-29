const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');
const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');

const awsConfig = {
  region: process.env.AWS_REGION || 'ap-south-1',
};

// Support LocalStack endpoint for local Docker/K8s testing at $0 cost
if (process.env.AWS_ENDPOINT_URL) {
  awsConfig.endpoint = process.env.AWS_ENDPOINT_URL;
  awsConfig.forcePathStyle = true;
}

const s3Client = new S3Client(awsConfig);
const sqsClient = new SQSClient(awsConfig);
const snsClient = new SNSClient(awsConfig);

/**
 * Uploads a buffer to Amazon S3 (or LocalStack S3) when STORAGE_PROVIDER=s3.
 * @param {Buffer} buffer
 * @param {string} key
 * @param {string} contentType
 * @returns {Promise<{ url: string, publicId: string }>}
 */
async function uploadToS3(buffer, key, contentType) {
  const bucket = process.env.S3_BUCKET_NAME || 'vyaparvoice-media';
  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );

  const baseUrl = process.env.AWS_ENDPOINT_URL
    ? `${process.env.AWS_ENDPOINT_URL.replace(/\/$/, '')}/${bucket}`
    : `https://${bucket}.s3.${awsConfig.region}.amazonaws.com`;

  return {
    url: `${baseUrl}/${key}`,
    publicId: key,
  };
}

/**
 * Publishes domain events (e.g., ORDER_CREATED, BILL_CREATED) to Amazon SQS.
 * Safe no-op when SQS_QUEUE_URL is not configured (e.g., Vercel / basic local dev).
 * @param {string} eventType
 * @param {object} payload
 */
async function publishEvent(eventType, payload) {
  const queueUrl = process.env.SQS_QUEUE_URL;
  if (!queueUrl) return;

  try {
    await sqsClient.send(
      new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify({
          eventType,
          timestamp: new Date().toISOString(),
          payload,
        }),
      })
    );
  } catch (err) {
    console.warn(`[AWS SQS] Failed to publish ${eventType}:`, err.message);
  }
}

/**
 * Publishes an operational alert to Amazon SNS (e.g., new order / voice bill).
 * Safe no-op when SNS_TOPIC_ARN is not configured.
 * @param {string} subject
 * @param {string} message
 */
async function publishAlert(subject, message) {
  const topicArn = process.env.SNS_TOPIC_ARN;
  if (!topicArn) return;

  try {
    await snsClient.send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: subject.slice(0, 100),
        Message: message,
      })
    );
  } catch (err) {
    console.warn(`[AWS SNS] Failed to publish alert:`, err.message);
  }
}

module.exports = {
  s3Client,
  sqsClient,
  snsClient,
  uploadToS3,
  publishEvent,
  publishAlert,
};
