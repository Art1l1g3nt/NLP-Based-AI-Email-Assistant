// Script to update Client ID in all files
// Run this after you get your new Client ID from Google Cloud Console

const fs = require('fs');
const path = require('path');

// Replace this with your actual Client ID from Google Cloud Console
const NEW_CLIENT_ID = 'YOUR_ACTUAL_CLIENT_ID_HERE';

const filesToUpdate = [
    'src/services/simpleGmailService.ts',
    'test-gmail-connection.html',
    'debug-gmail.html'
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

if (NEW_CLIENT_ID === 'YOUR_ACTUAL_CLIENT_ID_HERE') {
    console.log('❌ Please update the NEW_CLIENT_ID variable in this script with your actual Client ID first!');
    console.log('📋 Steps:');
    console.log('1. Get your Client ID from Google Cloud Console');
    console.log('2. Replace "YOUR_ACTUAL_CLIENT_ID_HERE" with your actual Client ID');
    console.log('3. Run this script again');
    process.exit(1);
}

filesToUpdate.forEach(file => {
    updateClientId(file, 'YOUR_NEW_CLIENT_ID_HERE', NEW_CLIENT_ID);
});

console.log('\n🎉 Client ID update complete!');
console.log('📝 Next steps:');
console.log('1. Test your Gmail connection at http://localhost:8081/debug-gmail.html');
console.log('2. Make sure your app is running on the correct port');
