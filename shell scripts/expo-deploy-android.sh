#!/bin/bash

set -e

echo "Downloading virtualenv"
pip install virtualenv

echo "Creating virtual environment"
virtualenv .venv

echo "Activating virtual environment"
source .venv/bin/activate

echo "Changing directory"
cd src/HappinessApp-ReactNative

echo "Installing necessary packages"
npm install package.json

echo "Checking eas.json file existance"
test -f eas.json

echo "Download eas-cli"
npm install -g eas-cli

echo "Building apk file"
eas build -p android --profile preview --platform android

echo "Deleting Venv"
deactivate
rm -r -f .venv
