import { Q, flow, steps, table, vs, bars, tree } from '../kit.js';

export default [
  Q('signed-upload', 'Users upload videos of 2 GB. Your servers are at their limit. What do you change?',
    'Let the browser upload directly to the storage, with a signed address. Your server only checks the user and creates this address.',
    ['A signed address allows one thing only: this file, this way, for the next 10 minutes. The key of the cloud never leaves your server.',
      'For large files, use a multipart upload: pieces of 10 to 100 MB, several at a time. If the network breaks, only one piece is repeated. Delete unfinished uploads with a lifecycle rule, because they cost money and are not visible in the list.',
      'Do not trust what arrives. Choose the file name yourself, limit the size in the signature, and let an event start a check: real type, virus scan, small preview. Only after that does the file go to the public place. Serve it from another domain, so that an uploaded HTML page cannot attack your site.'],
    flow([['Browser', 'may I?'], ['Your server', 'signs for 10 min'], ['Browser → storage', '2 GB directly'], ['Event', 'check, then publish']]),
    ['What does the signed address contain?', 'Permission for one file and a short time', 'The secret key of your account', 'The password of the user', 'It has only a signature that was made with the key.'],
    `import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const url = await getSignedUrl(new S3Client({}), new PutObjectCommand({
  Bucket: 'uploads-unchecked',
  Key: \`\${user.id}/\${crypto.randomUUID()}\`,   // never the name from the user
  ContentType: 'video/mp4',
}), { expiresIn: 600 });`),
  Q('no-internet', 'A server in a private subnet cannot install updates. What are the ways out, and what do they cost?',
    'It needs a way out without a way in. For the internet, that is a NAT gateway. For services of the cloud itself, use private endpoints, which are cheaper and safer.',
    ['Check in this order: route table (is there a route for 0.0.0.0/0?), security group (outgoing), network ACL (both directions, because it does not remember connections), and then DNS.',
      'A NAT gateway costs per hour and per gigabyte. Many surprises on the bill come from here: servers load terabytes from S3 through it. A gateway endpoint for S3 and DynamoDB is free and takes this traffic away.',
      'Use one NAT gateway per zone. With one for all, you pay for traffic between zones, and if its zone fails, all others are cut off too. In a very safe environment, there is no way out at all: updates come from an own copy, and every allowed address is on a list.'],
    table(['Way', 'For', 'Cost'], [['NAT gateway', 'the internet', 'per hour and per GB'], ['Gateway endpoint', 'S3, DynamoDB', 'free'], ['Interface endpoint', 'other cloud services', 'per hour, less per GB']]),
    ['Private servers read 50 TB a month from S3 through a NAT gateway. What saves the most?', 'A gateway endpoint for S3', 'A second NAT gateway', 'Larger servers', 'The traffic then no longer goes through the NAT gateway.'],
    `resource "aws_vpc_endpoint" "s3" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.ap-south-1.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [aws_route_table.private.id]
}`),
  Q('poison-message', 'One broken message blocks the whole queue again and again. How do you handle it?',
    'After a few failed tries, move it to a second queue, the dead letter queue. The rest goes on, and you look at the broken ones in peace.',
    ['Without this, the message comes back after each error, forever. It costs money, fills the logs, and in an ordered queue it stops everything behind it.',
      'Set an alarm for "dead letter queue is not empty". Otherwise nobody looks there, and the messages are deleted after 14 days. After fixing the bug, send them back into the main queue.',
      'Two settings are often wrong. The visibility timeout must be longer than the work takes, for functions about six times as long. Otherwise a second worker gets the same message while the first is still working. And messages can arrive twice, so the work must be harmless if it is repeated.'],
    flow([['Queue', 'message'], ['Worker', 'fails'], ['5 tries', 'then move it'], ['Dead letter queue', 'alarm'], ['Fix the bug', 'send back']]),
    ['The work takes 60 seconds, and the visibility timeout is 30 seconds. What happens?', 'A second worker gets the same message', 'The message is deleted', 'The worker is stopped after 30 seconds', 'After 30 seconds, the queue believes that the first worker is dead.'],
    `resource "aws_sqs_queue" "orders" {
  name                       = "orders"
  visibility_timeout_seconds = 180
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.orders_dead.arn
    maxReceiveCount     = 5
  })
}`),
  Q('keyless-ci', 'GitHub Actions has a cloud key with full rights in its settings. What is better?',
    'No key at all. The job proves who it is with a short token (OIDC), and the cloud gives it rights for one hour, and only for this repository and branch.',
    ['A long-lived key works from anywhere, for anyone, until someone notices. Stolen keys from CI are one of the most common ways into a company.',
      'How it works: GitHub signs a token that says "repository shop, branch main". Your cloud trusts this signature, checks the text, and gives out a temporary key.',
      'The condition is the critical point. If you only check that the token comes from GitHub, every repository in the world can use your role. Always check `sub` with repository and branch or environment. Also give the role only what the release needs, and use a different one for tests than for production.'],
    vs(['Saved key', 'Valid for years', 'Works from anywhere', 'Must be changed by hand'], ['OIDC token', 'Valid for an hour', 'Only this repo and branch', 'Nothing to store']),
    ['The role trusts all tokens from GitHub, without a condition for "sub". What is the danger?', 'Any repository on GitHub can use the role', 'The token is valid forever', 'Your own jobs are refused', 'All tokens have the same sender. Only sub says which repository it is.'],
    `"Condition": {
  "StringEquals": {
    "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
    "token.actions.githubusercontent.com:sub": "repo:shop-company/shop:ref:refs/heads/main"
  }
}`),
  Q('many-accounts', 'Why do large companies have dozens of cloud accounts instead of one?',
    'An account is the strongest wall in the cloud. If something goes wrong in one, because of a mistake or an attack, the others are safe.',
    ['Within one account, everything depends on perfect rights. One star too many, and the test system can delete production. Limits are also shared: a load test uses up the functions that the shop needs.',
      'The usual division: one account per product and environment, one for logs that nobody can change, one for backups, and one for people to log in. The main account at the top pays the bill and runs nothing.',
      'Rules from above (service control policies) count for everyone, even for administrators: "Only in these regions", "Nobody switches off the logs". People log in once with SSO and get temporary rights. Create new accounts with code, so that logs, alarms and a budget are there from the first minute.'],
    tree(['Organisation', [['Security', ['logs', 'backups']], ['Shop', ['test', 'production']], ['Data', ['test', 'production']]]]),
    ['Someone takes over the test account of the shop. What can they delete in production?', 'Nothing, unless production trusts the test account', 'Everything, because the bill is shared', 'Only the backups', 'Rights end at the border of the account.'],
    `{
  "Effect": "Deny",
  "Action": ["cloudtrail:StopLogging", "cloudtrail:DeleteTrail"],
  "Resource": "*"
}`),
];
