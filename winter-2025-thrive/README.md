# Thrive App

## Partner Intro
 * Primary Partner
    * Name: Robert Lowenstein
    * Title: VP of Investment and Operations at Bellwoods Strategic Capital
    * Email: robbielowenstein@bellwoodscapital.com
 * Developer Partner Contact (Past Student of CSC301)
    * Name: Jamie Hu
    * Title: Student at the University of Toronto
    * Email: jamie.hu@mail.utoronto.ca
 * TA
    * Name: Abdullah Rasul
    * Email: abdullah.rasul@mail.utoronto.ca

Bellwoods Strategic Capital is an investment firm specializing in the software industry. They focus on acquiring software companies and providing active management to foster growth post-acquisition. Their approach emphasizes long-term success through selective acquisitions, treating people right, and maintaining a long-term focus.

## Description about the project
The Bellwoods Capital project is a mobile application, the Thirve App, designed to promote user happiness and goal achievement through personalized daily exercises based on positive psychology. The app offers exercises such as gratitude journaling, mindfulness practices, and goal-oriented activities, combined with a buddy system to encourage accountability and social support. 
The problem it addresses is the difficulty people face in consistently engaging with activities that improve mental well-being. By combining proven happiness exercises with goal pursuit, the app motivates users to invest time in their mental health. The tailored exercises and accountability features ensure a personalized, engaging experience that helps users stay committed to improving their happiness and achieving their goals.
​
## Key Features
 * Personalized Daily Exercises
    * Users receive tailored daily exercises designed to promote happiness and personal growth.
    * Exercises are rooted in positive psychology, including activities like gratitude journaling, mindfulness practices, and acts of kindness.
    * The app uses algorithms to prioritize and recommend exercises based on user preferences and historical data.
 * Goal-Oriented Activities
    * Users can set personal goals, and the app integrates these goals into the daily exercises to maintain engagement.
    * Goal pursuit adds a tangible incentive to sustain user participation, blending personal ambition with mental well-being practices.
 * Buddy System and Social Accountability
    * A key feature is pairing users with accountability buddies for mutual encouragement and feedback.
    * The buddy system fosters a sense of community and motivation, improving exercise completion rates and overall engagement.
 * User-Generated Content and Exercise Customization
    * Users can upload their own exercises or modules, enabling the app to grow its content library dynamically.
    * This feature encourages collaboration among users, experts, and contributors while ensuring diverse and effective content.
 * Analytics and Progress Tracking
    * The app tracks user statistics, including module completion rates, exercise effectiveness, and user feedback.
    * Data collected allows for continuous customization of the user experience and serves as a research tool for assessing intervention efficacy.

  <table>
  <tr>
  <td>Buddies</td>
  <td>Chat</td>
  <td>User Quests</td>
  <td>Journey & Quest</td>
  </tr>
  <tr>
    <td><img src="deliverables/D2/images/Buddies.jpg" alt="Buddies" height="200"></td>
    <td><img src="deliverables/D2/images/Chat.jpg" alt="Chat" height="200"></td>
    <td><img src="deliverables/D2/images/User Quests.jpg" alt="User Quests" height="200"></td>
    <td><img src="deliverables/D2/images/Quest.jpg" alt="Journey and Quest" height="200"></td>
  </tr>
</table>

 
​
## Instructions
To access the app, the user must register. This options shows up immediately when the user first opens the app and is not already signed in. The user is asked their Name, Last Name, and Email ID, as well as a Username and Password after which they can complete registration.

### Development requirements
#### Setting up NVM and Node.js for Windows
* Download the nvm-setup.exe from the following link: https://github.com/coreybutler/nvm-windows/releases
* Once the file has been downloaded, open the installer AS AN ADMINISTRATOR and run the installer.
* Open command prompt AS AN ADMINISTRATOR.
* In command prompt, enter ```nvm -v``` to make sure nvm is installed.
* Install node.js by running the following two commands. These commands will install node.js version 20.8.1, which is found to have the least amount of errors when you run the app.
    * ```nvm install 20.8.1```
    * ```nvm run 20.8.1```
* You can use the command ```nvm list``` to check if you have the correct version of node.js running.
#### Setting up NVM and Node.js on Mac
* In your terminal, run the following command. This will clone the nvm repository to a ~/.nvm directory and add the nvm configuration to the bash or zsh profile.
```curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.1/install.sh | bash```
* Reconfigure the shell by either restarting or by running ```source ~/.bashrc````.
* Run ```nvm -v```. If it does not return the nvm version, nvm may not have been added to your profile. Do the following to rectify this:
    * Using vim or nano, view the profile file (~/.zshrc for zsh or ~/.bash_profile  for bash). 
    * Add the configuration below to the file.
    ```
    export NVM_DIR="$HOME/.nvm" 
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # This loads nvm
    [ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"  # This loads nvm bash_completion
    ```
* Install node.js by running the following two commands. These commands will install node.js version 20.8.1, which is found to have the least amount of errors when you run the app.
    * ```nvm install 20.8.1```
    * ```nvm run 20.8.1```
* You can use the command nvm list to check if you have the correct version of node.js running.
#### Setting Up Yarn
* Run the following command in your command prompt/terminal: ```npm install --global yarn```
* Check that it has been installed with ```yarn –-version```
#### Setting up your code editor / virtual environment
* Open up your code editor and clone the repository onto your machine using git. 
* Navigate to the outermost folder containing the project on your terminal.
* To install a virtual environment, run the following commands:    
    ```
    pip install virtualenv
    virtualenv .venv 
    ```
Mac: ```source .venv/bin/activate```\
Windows: ```.venv\Scripts\activate``` OR ```.venv\scripts\activate```
* There is a bat file in .venv\Scripts that when run turns on the Python virtual environment. 
* If git is tracking the .venv folder, then add the .venv folder to the .gitignore file.
* If you successfully set up the virtual environment, (.venv) will show up at the very beginning of each line in your terminal.
* Next, navigate to the HappinessApp-ReactNative folder on your terminal, which is the frontend directory.
* Run the command ```npm install package.json``` to ensure you download all the required dependencies.
* You should be ready to code! We recommend running the application once before you start to set up the final parts.
#### Set up Expo Go
This setup is for testing the app using your phone.
* Download Expo Go on your phone through the App Store.
* Log in to Expo Go with the Bellwoods account using the following credentials:
  * Username: bellwoods
  * Email: bellwoodspw@gmail.com
  * Password: HappyApp2022
#### Running the frontend
* Ensure you are in the src/HappinessApp-ReactNative folder on your terminal.
* Make sure the backend server you are trying to connect to is active. To do so, open src/HappinessApp-ReactNative/contexts/networkingHelpers/BackendURL.js and check the URL which the frontend will try to connect to.
  * Local backend: Find the constant **url** in this file and replace the empty string with your IPv4 address, which you can find in the properties section of your Wifi settings.
  * Heroku: Uncomment the Heroku url, and comment the local url.
* Run the command ```npm start``` or ```yarn run```. If successful, a QR code will be generated in your terminal.
  * Note: If the previous two commands do not work, use ```npx expo start -—tunnel```.
  * If you don't have expo-cli installed, the terminal will prompt you to install it. Follow their steps to install expo-cli and try running npm start again once it has installed.
* Once the QR code is generated:
  * If you are using an emulator, select the correct option (Android or iOS) shown below the QR code using the terminal.
  * If you are using Expo Go on an iPhone, scan the QR code using your camera.
  * If you are using Expo Go on an Android, open the Expo Go app and scan the QR code using the app.
* For the very first time doing this process, you will need to enter the Expo login credentials as prompted on the terminal or the app may not update on your phone.
* Once the app has rendered on your phone or emulator, you should be able to see a login screen. Make a new account, or use the provided test account:
    * Username: bellwoods_test
    * Password: b3llw00d$-pass

 
## Deployment and Github Workflow
### Accessing the App
To access the app on your device, follow the steps below based on your operating system. iOS users can download the app directly from the App Store, while Android users need to install the APK file manually from the project's root directory.

#### For iOS Users:
1. Open the App Store on your iPhone or iPad.
2. Search for "Thrive: Happy Habits" or use the direct link: [Thrive: Happy Habits on App Store.](https://apps.apple.com/ca/app/thrive-happy-habits/id6473956994)
3. Tap Download and install the app on your device.

#### For Android Users (APK Installation):
1. Navigate to the project’s root directory.
2. Open the APK files folder.
3. Locate the latest APK file and transfer it to your Android device.
4. On your Android device, go to Settings > Security, and enable Install from Unknown Sources (if not already enabled).
5. Open the APK file and follow the on-screen instructions to install the app.

### Github Workflow
 * There are main and dev branches. When a member works on his part, branch out from the dev branch only. He can only pull from and merge with dev branch. When he wants to merge, he should make a pull request and discuss with other members in his subteam before merging. 
 * Rebase merge is preferred
 * Write custom test cases. After they are passed. Use Docker to containerize the Django backend and publish it on Heroku. 
Git Rules
1. Always create branches from dev
2. Force update and change commit history on your own branch
3. Use git push --force-with-lease instead of -f
3. Always use git pull --rebase origin dev to rebase on the origin dev branch before creating a pull request


## Licenses
This project is licensed under the **MIT License**, which is widely recognized for its permissiveness and simplicity. The MIT License allows for both personal and commercial use, modification, and distribution of the code. It also provides the freedom for other developers and collaborators, including those working with our partners, to contribute to the codebase as needed. 

By choosing the MIT License, we aim to foster an open and collaborative environment that accelerates development and promotes innovation while maintaining legal clarity and ease of use for all contributors.
