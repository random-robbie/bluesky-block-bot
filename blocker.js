// Required dependencies:
// npm install @atproto/api dotenv pino chalk readline
import { BskyAgent } from '@atproto/api'
import dotenv from 'dotenv'
import pino from 'pino'
import chalk from 'chalk'
import readline from 'readline'

// Load environment variables
dotenv.config()

// Setup logging
const logger = pino({
  level: 'info',
  transport: {
    target: 'pino-pretty'
  }
})

// Configuration
const RATE_LIMIT_DELAY = parseInt(process.env.RATE_LIMIT_DELAY) || 2000 // 2 second delay between requests
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES) || 3
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE) || 50
const DRY_RUN = process.env.DRY_RUN === 'true'

class BlueskyBlocker {
  constructor() {
    this.agent = new BskyAgent({
      service: 'https://bsky.social'
    })
    this.stats = {
      totalFollowers: 0,
      successfulBlocks: 0,
      failedBlocks: 0,
      skipped: 0,
      startTime: null,
      endTime: null
    }
    this.failedUsers = []
  }

  async initialize() {
    try {
      await this.agent.login({
        identifier: process.env.BLUESKY_USERNAME,
        password: process.env.BLUESKY_PASSWORD
      })
      console.log('🔐 Successfully logged into Bluesky')
    } catch (error) {
      logger.error('❌ Failed to login to Bluesky:', error)
      throw error
    }
  }

  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  formatDuration(ms) {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`
  }

  async getProfile(username) {
    try {
      const profile = await this.agent.getProfile({ actor: username })
      return profile.data
    } catch (error) {
      logger.error(`❌ Failed to get profile for ${username}:`, error)
      throw error
    }
  }

  async* getFollowersBatch(did) {
    let cursor = null
    let batch = []

    try {
      do {
        const response = await this.agent.getFollowers({ actor: did, limit: 100, cursor })
        batch.push(...response.data.followers)

        // Yield batch when it reaches BATCH_SIZE or when pagination ends
        if (batch.length >= BATCH_SIZE || !response.data.cursor) {
          yield batch
          batch = []
        }

        cursor = response.data.cursor
        if (cursor) {
          await this.sleep(RATE_LIMIT_DELAY)
        }
      } while (cursor)

      // Yield any remaining followers
      if (batch.length > 0) {
        yield batch
      }
    } catch (error) {
      logger.error(`❌ Failed to get followers:`, error)
      throw error
    }
  }

  async countFollowers(did) {
    try {
      const response = await this.agent.getFollowers({ actor: did, limit: 1 })
      return response.data.followers.length > 0 ? (response.data.cursor ? '100+' : response.data.followers.length) : 0
    } catch (error) {
      logger.error(`❌ Failed to count followers:`, error)
      return 'unknown'
    }
  }

  async blockUser(follower, retryCount = 0) {
    try {
      if (DRY_RUN) {
        this.stats.skipped++
        console.log(chalk.blue(`[DRY RUN] Would block: ${follower.handle} (${follower.did})`))
        console.log(chalk.gray(`   👤 Display Name: ${follower.displayName || 'N/A'}`))
        return
      }

      // Use app.bsky.graph.block instead of mute
      await this.agent.app.bsky.graph.block.create(
        { repo: this.agent.session.did },
        { subject: follower.did, createdAt: new Date().toISOString() }
      )

      this.stats.successfulBlocks++
      console.log(chalk.green(`🚫 Blocked user: ${follower.handle} (${follower.did})`))
      console.log(chalk.gray(`   👤 Display Name: ${follower.displayName || 'N/A'}`))
      console.log(chalk.gray(`   📊 Progress: ${this.stats.successfulBlocks}/${this.stats.totalFollowers} blocked`))
      await this.sleep(RATE_LIMIT_DELAY)
    } catch (error) {
      if (retryCount < MAX_RETRIES) {
        console.log(chalk.yellow(`⚠️  Failed to block ${follower.handle}, retrying... (${retryCount + 1}/${MAX_RETRIES})`))
        await this.sleep(RATE_LIMIT_DELAY * 2)
        return this.blockUser(follower, retryCount + 1)
      }
      this.stats.failedBlocks++
      this.failedUsers.push({
        handle: follower.handle,
        did: follower.did,
        displayName: follower.displayName,
        error: error.message
      })
      console.log(chalk.red(`❌ Failed to block ${follower.handle} after ${MAX_RETRIES} attempts: ${error.message}`))
    }
  }

  printStats() {
    const duration = this.stats.endTime - this.stats.startTime
    console.log('\n📊 Block Operation Statistics 📊')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log(`🎯 Total Followers: ${this.stats.totalFollowers}`)

    if (DRY_RUN) {
      console.log(`👁️  Skipped (Dry Run): ${this.stats.skipped}`)
    } else {
      console.log(`✅ Successful Blocks: ${this.stats.successfulBlocks}`)
      console.log(`❌ Failed Blocks: ${this.stats.failedBlocks}`)
      if (this.stats.totalFollowers > 0) {
        console.log(`✨ Success Rate: ${Math.round((this.stats.successfulBlocks/this.stats.totalFollowers)*100)}%`)
      }
    }

    console.log(`⏱️  Duration: ${this.formatDuration(duration)}`)

    if (!DRY_RUN && this.stats.successfulBlocks > 0) {
      console.log(`⚡ Average Block Rate: ${Math.round((this.stats.successfulBlocks / (duration/1000)) * 60)} blocks/minute`)
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━')

    if (this.failedUsers.length > 0) {
      console.log('\n⚠️  Failed Users:')
      this.failedUsers.forEach(user => {
        console.log(`  - ${user.handle} (${user.did}): ${user.error}`)
      })
    }
  }

  async askConfirmation(question) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    })

    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close()
        resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes')
      })
    })
  }

  async blockAllFollowers(username) {
    try {
      console.log(chalk.cyan(`🎯 Starting mass block for followers of ${username}`))

      if (DRY_RUN) {
        console.log(chalk.blue('🔍 DRY RUN MODE - No actual blocks will be performed'))
      }

      this.stats.startTime = Date.now()

      // Get target user's profile
      const profile = await this.getProfile(username)
      console.log(chalk.cyan(`📝 Fetching followers for @${profile.handle}...`))

      // Ask for confirmation before proceeding
      if (!DRY_RUN) {
        const confirm = await this.askConfirmation(
          chalk.yellow(`\n⚠️  This will block ALL followers of @${profile.handle}. Are you sure? (y/N): `)
        )

        if (!confirm) {
          console.log(chalk.yellow('❌ Operation cancelled by user'))
          return
        }
      }

      let batchNumber = 0

      // Process followers in batches
      for await (const batch of this.getFollowersBatch(profile.did)) {
        batchNumber++
        this.stats.totalFollowers += batch.length
        console.log(chalk.cyan(`\n📦 Processing batch ${batchNumber} (${batch.length} users)...`))

        // Block each follower in the batch
        for (const follower of batch) {
          try {
            await this.blockUser(follower)
          } catch (error) {
            // Continue with next follower even if one fails
            continue
          }
        }
      }

      this.stats.endTime = Date.now()
      this.printStats()

      if (DRY_RUN) {
        console.log(chalk.blue('✨ Dry run completed'))
      } else {
        console.log(chalk.green('✨ Mass block operation completed'))
      }
    } catch (error) {
      console.log(chalk.red('❌ Mass block operation failed:', error))
      throw error
    }
  }
}

// Main execution
async function main() {
  const targetUsername = process.argv[2]

  console.log(chalk.cyan('🤖 Bluesky Mass Blocker v2.0\n'))

  if (!targetUsername) {
    console.log(chalk.red('❌ Please provide a target username as a command line argument'))
    console.log(chalk.gray('\nUsage: node blocker.js <username>'))
    console.log(chalk.gray('\nEnvironment variables:'))
    console.log(chalk.gray('  BLUESKY_USERNAME    - Your Bluesky username'))
    console.log(chalk.gray('  BLUESKY_PASSWORD    - Your Bluesky password'))
    console.log(chalk.gray('  DRY_RUN            - Set to "true" for dry run mode (default: false)'))
    console.log(chalk.gray('  RATE_LIMIT_DELAY   - Delay between requests in ms (default: 2000)'))
    console.log(chalk.gray('  MAX_RETRIES        - Max retry attempts (default: 3)'))
    console.log(chalk.gray('  BATCH_SIZE         - Batch processing size (default: 50)'))
    process.exit(1)
  }

  if (!process.env.BLUESKY_USERNAME || !process.env.BLUESKY_PASSWORD) {
    console.log(chalk.red('❌ Missing required environment variables: BLUESKY_USERNAME and BLUESKY_PASSWORD'))
    process.exit(1)
  }

  const blocker = new BlueskyBlocker()

  try {
    await blocker.initialize()
    await blocker.blockAllFollowers(targetUsername)
  } catch (error) {
    console.log(chalk.red('❌ Script execution failed:', error.message))
    process.exit(1)
  }
}

main()
