#!/bin/bash

# Safe Check-In Kenya - Setup Script
# This script helps you set up and run the app for the first time

echo "🇰🇪 Welcome to Safe Check-In Kenya!"
echo "======================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v16 or higher first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm."
    exit 1
fi

echo "✅ npm found: $(npm --version)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully!"

# Check if .env file exists
if [ ! -f .env ]; then
    echo ""
    echo "⚠️  No .env file found!"
    echo "   Creating .env file with default values..."
    
    cat > .env << EOF
SUPABASE_PROJECT_URL=https://uixdgeszjjzpbxkjrwwg.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_TZVEkgieB_OAgVunE-WRXA_dClWDbwz
AFRICAS_TALKING_USERNAME=your_username_here
AFRICAS_TALKING_API_KEY=your_api_key_here
MPESA_CONSUMER_KEY=your_consumer_key_here
MPESA_CONSUMER_SECRET=your_consumer_secret_here
MPESA_SHORTCODE=your_shortcode_here
MPESA_PASSKEY=your_passkey_here
EOF
    
    echo "✅ .env file created"
    echo "   ⚠️  IMPORTANT: Update the .env file with your actual API keys!"
fi

# Instructions
echo ""
echo "======================================"
echo "🎉 Setup Complete!"
echo "======================================"
echo ""
echo "Next Steps:"
echo ""
echo "1️⃣  Set up Supabase Database:"
echo "   - Go to: https://supabase.com/dashboard/project/uixdgeszjjzpbxkjrwwg"
echo "   - Open SQL Editor"
echo "   - Run the contents of: supabase-schema.sql"
echo ""
echo "2️⃣  Start the Development Server:"
echo "   npm start"
echo ""
echo "3️⃣  Run on Your Device:"
echo "   - Scan the QR code with Expo Go app"
echo "   - Or press 'i' for iOS simulator"
echo "   - Or press 'a' for Android emulator"
echo ""
echo "4️⃣  Test the App:"
echo "   - Create an account"
echo "   - Log in"
echo "   - Try the check-in feature"
echo "   - Add emergency contacts"
echo ""
echo "📚 Documentation:"
echo "   - README.md - Full documentation"
echo "   - QUICKSTART.md - Detailed setup guide"
echo "   - PROJECT_SUMMARY.md - What's built and what's next"
echo ""
echo "🐛 Troubleshooting:"
echo "   - If you get errors, try: npx expo start -c (clears cache)"
echo "   - Check that your internet connection is working"
echo "   - Verify Supabase credentials in .env file"
echo ""
echo "======================================"
echo "Ready to build something amazing! 🚀"
echo "======================================"
echo ""

# Ask if user wants to start the server now
read -p "Do you want to start the development server now? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🚀 Starting Expo development server..."
    npm start
fi
