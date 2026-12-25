// Gmail Integration Test Script
// Run this after fixing OAuth configuration to test Gmail functionality

const { simpleGmailService } = require('./src/services/simpleGmailService.ts');

async function testGmailIntegration() {
    console.log('🧪 Starting Gmail Integration Test...\n');
    
    try {
        // Step 1: Initialize Gmail service
        console.log('1️⃣ Initializing Gmail service...');
        await simpleGmailService.initialize();
        console.log('✅ Gmail service initialized successfully\n');
        
        // Step 2: Test authentication
        console.log('2️⃣ Testing authentication...');
        const isAuthenticated = await simpleGmailService.authenticate();
        if (isAuthenticated) {
            console.log('✅ Authentication successful\n');
        } else {
            throw new Error('Authentication failed');
        }
        
        // Step 3: Get current user info
        console.log('3️⃣ Getting user information...');
        const userEmail = await simpleGmailService.getCurrentUserEmail();
        console.log(`✅ Connected as: ${userEmail}\n`);
        
        // Step 4: Test fetching emails
        console.log('4️⃣ Testing email fetching...');
        const emails = await simpleGmailService.fetchLatestEmails(5);
        console.log(`✅ Successfully fetched ${emails.length} emails\n`);
        
        // Display sample emails
        console.log('📧 Sample emails:');
        emails.forEach((email, index) => {
            console.log(`\n${index + 1}. From: ${email.sender}`);
            console.log(`   Subject: ${email.subject}`);
            console.log(`   Date: ${email.timestamp.toLocaleString()}`);
            console.log(`   Read: ${email.isRead ? 'Yes' : 'No'}`);
            console.log(`   Preview: ${email.body.substring(0, 100)}...`);
        });
        
        // Step 5: Test fetching sent emails
        console.log('\n5️⃣ Testing sent emails fetching...');
        const sentEmails = await simpleGmailService.fetchLatestSentEmails(3);
        console.log(`✅ Successfully fetched ${sentEmails.length} sent emails\n`);
        
        // Display sample sent emails
        console.log('📤 Sample sent emails:');
        sentEmails.forEach((email, index) => {
            console.log(`\n${index + 1}. To: ${email.recipient}`);
            console.log(`   Subject: ${email.subject}`);
            console.log(`   Date: ${email.timestamp.toLocaleString()}`);
            console.log(`   Preview: ${email.body.substring(0, 100)}...`);
        });
        
        console.log('\n🎉 Gmail integration test completed successfully!');
        console.log('\nYour Gmail integration is working properly. You can now:');
        console.log('• Fetch incoming emails');
        console.log('• Fetch sent emails');
        console.log('• Send new emails (if needed)');
        console.log('• Access user information');
        
    } catch (error) {
        console.error('\n❌ Gmail integration test failed:');
        console.error(`Error: ${error.message}`);
        
        if (error.message.includes('idpiframe_initialization_failed')) {
            console.error('\n🔧 This error indicates OAuth configuration issues:');
            console.error('1. Make sure http://localhost:8081 is added to authorized origins');
            console.error('2. Wait 2-3 minutes for changes to propagate');
            console.error('3. Clear browser cache and try again');
        } else if (error.message.includes('Authentication failed')) {
            console.error('\n🔧 Authentication issues:');
            console.error('1. Make sure you complete the OAuth flow');
            console.error('2. Grant all requested permissions');
            console.error('3. Check if popups are blocked');
        }
        
        console.error('\n📋 Next steps:');
        console.error('1. Fix OAuth configuration in Google Cloud Console');
        console.error('2. Follow the guide in OAUTH_SETUP_FIX.md');
        console.error('3. Test again after making changes');
    }
}

// Run the test
testGmailIntegration();
