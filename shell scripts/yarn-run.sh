#!/bin/bash
. ~/.nvm/nvm.sh

set -e

echo "Checking for Node Version Manager (NVM)"
nvm -v

echo "Installing and running Node version 16.3.0"
nvm install 16.3.0
nvm run 16.3.0

echo "Checking for virtual environment"
if [ ! -d .venv ]; then 
  echo "Creating venv"
  python3 -m venv .venv
fi

echo "What is your OS (1 for Windows, anything else for Mac)"
read os
echo "Activating venv"
if [ $os -eq "1" ]; then
  .venv\Scripts\activate
else
  source .venv/bin/activate
fi
  
echo "Installing Packages"
cd src/HappinessApp-ReactNative
npm install package.json

echo "Checking for Yarn" 
if [ ! yarn --version ]; then
  echo "Installing Yarn"
  npm install --global yarn
fi

echo "Installing Dependencies"
yarn install

echo "Running Yarn (1 for iOS, anything else for android)"
read version
if [ $version -eq "1" ]; then
  yarn run ios
else
  yarn run android
fi
