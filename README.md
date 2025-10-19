# 🚫 Bluesky Mass Block Tool

A robust Node.js script for security researchers and penetration testers to analyze follower relationships and test block functionality on Bluesky Social. This tool allows you to block all followers of a specified user with built-in rate limiting, error handling, batch processing, and detailed logging.

## 📊 Live Statistics & Features

Watch your blocking progress in real-time with detailed statistics:

```
🤖 Bluesky Mass Blocker v2.0

🔐 Successfully logged into Bluesky
🎯 Starting mass block for followers of target.username
📝 Fetching followers for @target.handle...

⚠️  This will block ALL followers of @target.handle. Are you sure? (y/N): y

📦 Processing batch 1 (50 users)...
🚫 Blocked user: user.handle (did:plc:abcdefg...)
   👤 Display Name: John Doe
   📊 Progress: 1/150 blocked

📊 Block Operation Statistics 📊
━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 Total Followers: 150
✅ Successful Blocks: 148
❌ Failed Blocks: 2
⏱️  Duration: 0h 5m 0s
⚡ Average Block Rate: 30 blocks/minute
✨ Success Rate: 99%
━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  Failed Users:
  - problem.user (did:plc:xyz123): Rate limit exceeded
  - another.user (did:plc:abc456): User not found
```

### 🌟 Key Features

- **Dry Run Mode**: Test the tool without actually blocking anyone
- **Confirmation Prompt**: Safety confirmation before blocking begins
- **Batch Processing**: Memory-efficient processing using async generators
- **Real-time Progress**: Watch blocks happen live with usernames and DIDs
- **Detailed Statistics**: Track success rates, speed, and completion time
- **Failed User Tracking**: See exactly which users failed to block and why
- **User-friendly Output**: Colorful console output with emojis and progress tracking
- **Configurable Rate Limiting**: Intelligent request throttling to prevent API abuse
- **Error Handling**: Comprehensive error catching and retry mechanisms with exponential backoff
- **Pagination Support**: Handles large follower lists efficiently
- **Environment Configuration**: Secure credential management via dotenv

## 🛠️ Prerequisites

- Node.js (v14+ recommended)
- npm or yarn package manager
- Bluesky account
- Valid authorization for security testing

## 📦 Installation

1. Clone the repository:
```bash
git clone https://github.com/random-robbie/bluesky-block-bot.git
cd bluesky-block-bot
```

2. Install dependencies:
```bash
npm install @atproto/api dotenv pino pino-pretty chalk readline
```

3. Create a `.env` file in the project root:
```env
BLUESKY_USERNAME=your.username
BLUESKY_PASSWORD=your_password

# Optional Configuration
DRY_RUN=false              # Set to "true" for dry run mode (default: false)
RATE_LIMIT_DELAY=2000      # Delay between requests in ms (default: 2000)
MAX_RETRIES=3              # Maximum retry attempts (default: 3)
BATCH_SIZE=50              # Batch processing size (default: 50)
```

## 🚀 Usage

### Basic Usage

Run the script with a target username:
```bash
node blocker.js target.username
```

The script will:
1. Log into your Bluesky account
2. Fetch the target user's profile
3. Ask for confirmation before proceeding
4. Process followers in batches
5. Display real-time progress and statistics

### Dry Run Mode

Test the script without actually blocking anyone:
```bash
DRY_RUN=true node blocker.js target.username
```

### Custom Configuration

Override default settings using environment variables:
```bash
# Slower rate limiting for cautious blocking
RATE_LIMIT_DELAY=5000 node blocker.js target.username

# Smaller batches for memory-constrained environments
BATCH_SIZE=25 node blocker.js target.username

# Combine multiple settings
DRY_RUN=true RATE_LIMIT_DELAY=1000 BATCH_SIZE=100 node blocker.js target.username
```

## 🎨 Output Explanation

The tool provides rich, colorful output with various indicators:
- 🤖 Tool information and version
- 🔐 Login status
- 🎯 Target information
- 🔍 Dry run mode indicator
- ⚠️ Confirmation prompts
- 📦 Batch processing progress
- 🚫 Block operations
- 👤 User information
- 📊 Progress updates
- ✅ Successful operations
- ❌ Failed operations
- ⚠️ Warnings and retries
- 👁️ Dry run statistics

## 🔧 Configuration

All configuration is done through environment variables in your `.env` file or inline:

| Variable | Default | Description |
|----------|---------|-------------|
| `BLUESKY_USERNAME` | (required) | Your Bluesky username |
| `BLUESKY_PASSWORD` | (required) | Your Bluesky password |
| `DRY_RUN` | `false` | Set to `true` to preview without blocking |
| `RATE_LIMIT_DELAY` | `2000` | Delay between requests in milliseconds |
| `MAX_RETRIES` | `3` | Maximum retry attempts for failed operations |
| `BATCH_SIZE` | `50` | Number of followers to process per batch |

### Configuration Tips

- **Rate Limiting**: Increase `RATE_LIMIT_DELAY` if you encounter API rate limits (e.g., 3000-5000ms)
- **Batch Size**: Reduce `BATCH_SIZE` for lower memory usage or increase for faster processing
- **Retries**: Increase `MAX_RETRIES` for unstable network connections

## 📝 Logging

The tool uses both Pino for file logging and Chalk for beautiful console output:
- Structured log files for audit trails
- Colorful console output for real-time monitoring
- Detailed progress and statistics
- Error and warning highlighting

## 🔄 Error Handling

The script handles various error scenarios with comprehensive error tracking:
- ❌ Network connectivity issues
- ⚠️ API rate limiting with exponential backoff
- ❌ Authentication failures
- ⚠️ Invalid usernames
- ❌ Failed block operations with detailed logging
- 📋 Failed user report showing which users couldn't be blocked and why

When blocking fails, the tool will:
1. Retry up to `MAX_RETRIES` times with increased delays
2. Log the specific error message
3. Continue processing other users
4. Display all failed users in the final statistics

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to your branch
5. Open a Pull Request

## 🐛 Bug Reports

Report bugs by opening an issue. Include:
- Detailed description
- Steps to reproduce
- Expected vs actual behavior
- Console output and logs

## 📜 License

MIT License - See LICENSE file for details

## ⚖️ Legal Disclaimer

This tool is provided for legitimate security research only. Users are responsible for:
- Obtaining proper authorization
- Complying with applicable laws
- Following responsible disclosure practices
- Adhering to Bluesky's Terms of Service

The author(s) assume no liability for misuse or damages arising from tool usage.

## 🔗 Related Projects

- [AT Protocol Documentation](https://atproto.com/docs)
- [Bluesky API Reference](https://github.com/bluesky-social/atproto)

## 🙋‍♂️ Support

For support:
1. Check existing issues
2. Review documentation
3. Open a new issue
4. Contact maintainers

## ✨ Acknowledgments

- AT Protocol team for API documentation
- Bluesky Social for platform access
- Community contributors

## Get a free VPS.

[![DigitalOcean Referral Badge](https://web-platforms.sfo2.cdn.digitaloceanspaces.com/WWW/Badge%203.svg)](https://www.digitalocean.com/?refcode=e22bbff5f6f1&utm_campaign=Referral_Invite&utm_medium=Referral_Program&utm_source=badge)

You get free $200 credit for 60 days if you sign up and add a payment method.

---
Made with ❤️ for the security research community
