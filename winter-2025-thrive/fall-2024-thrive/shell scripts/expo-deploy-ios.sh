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

echo "Add profile to your device"
eas device:create

echo "Waiting for 2 minutes for the device to be added"
sleep 120

echo "Ensure that your device is in developer mode, or the app will not open."

echo "Building ios app"
eas build --profile preview4 --platform ios

echo "Deleting Venv"
deactivate
rm -r -f .venv
