// Final script to update Client ID in all files
// Run this after you get your NEW Client ID from your OWN Google Cloud project

const fs = require('fs');
const path = require('path');

// Replace this with your ACTUAL NEW Client ID from YOUR Google Cloud project
const NEW_CLIENT_ID = '291911173132-3smjjcal281vq14d2nuunokq7ig70rs3.apps.googleusercontent.com';

const filesToUpdate = [
    'src/services/simpleGmailService.ts',
    'test-gmail-connection.html',
    'debug-gmail.html',
    'gmail-simple-working.html'
];

function updateClientId(filePath, oldText, newText) {
    try {
        const fullPath = path.join(__dirname, filePath);
        let content = fs.readFileSync(fullPath, 'utf8');
        
        if (content.includes(oldText)) {
            content = content.replace(oldText, newText);
            fs.writeFileSync(fullPath, content);
            console.log(`✅ Updated ${filePath}`);
        } else {
            console.log(`⚠️  ${filePath} - placeholder not found`);
        }
    } catch (error) {
        console.error(`❌ Error updating ${filePath}:`, error.message);
    }
}

console.log('🔄 Updating Client ID in all files...\n');

if (NEW_CLIENT_ID === 'YOUR_NEW_CLIENT_ID_HERE') {
    console.log('❌ Please update the NEW_CLIENT_ID variable in this script first!');
    console.log('📋 Steps:');
    console.log('1. Create your OWN Google Cloud project');
    console.log('2. Create your OWN OAuth client');
    console.log('3. Get your NEW Client ID');
    console.log('4. Replace "YOUR_NEW_CLIENT_ID_HERE" with your actual Client ID');
    console.log('5. Run this script again');
    process.exit(1);
}

// Update all files with the new Client ID
filesToUpdate.forEach(file => {
    updateClientId(file, '959763655433-eek723oikjppukcq94o8v4691c80qpoe.apps.googleusercontent.com', NEW_CLIENT_ID);
});

console.log('\n🎉 Client ID update complete!');
console.log('📝 Next steps:');
console.log('1. Test your Gmail connection at http://localhost:8081/gmail-simple-working.html');
console.log('2. Make sure your app is running on the correct port');
console.log('3. Your OAuth should work now!');
