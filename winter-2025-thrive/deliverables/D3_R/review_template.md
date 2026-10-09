## D3 - Project Review

Please fill in the template below. Some suggestions have been provided to help you understand how to answer each segment.

Before submission, please replace the suggestions (in italics) with your answers. You can keep the prompts though.

### Project Name: _Enter project name_
### Team Name, Team Number: _Enter team name and number who the project belongs to_

### Project Summary:
_Provide a short summary of the project. Capture details like what problem it aims to solve and what are the key contributions of the project._

### Introduction & Overview of the problem and the product:
_* Were you able to understand clearly the problem that the project is trying to solve?

Yes, the problem the project aims to solve is file disorganization in financial management. Many users struggle with keeping track of financial documents like receipts and tax forms. Savi Finance helps users upload, sort, organize, and manage these documents efficiently. Overall, the project aims to make financial document management simpler and more intuitive.

_* Were you able to get an overview of what the project is about?

Yes. It’s a file management web and mobile application that helps users organize their financial documents like receipts and tax forms. Users can access files through the app, sort them by date and category, and even view past tax years.

Currently, the app lets users view and filter files, but in the future, they’ll be able to upload, move, delete, and export files, plus create folders for better organization. The file management component is designed to make things easier by offering sorting, filtering options, and upcoming features like folder creation and exporting, so users don’t have to deal with a messy pile of financial documents.


_* Were you able to differentiate what the project does and how it differs from existing or prior work?_

Yes, the project clearly focuses on improving financial document management by allowing users to upload, organize, and access financial files such as receipts and tax forms. Unlike general cloud storage solutions (e.g., Google Drive, Dropbox), Savi Finance integrates these file management features directly into a personal finance platform, making financial tracking more seamless. Additionally, while existing budgeting or finance apps primarily focus on expense tracking and analytics, this project provides an integrated document management system, ensuring that users have all necessary financial records readily available for tax filing or financial planning.

_* Any points that would have helped you to get more information on this subject?_
- Does it support automatic categorization?
- When uploading files, is it manual-only, or is there an option for automatic processing? Regarding data statistics, is the process automated, or does it require manual input?
- What security measures are in place to protect sensitive financial documents?

### Project Deployment:
_* Were you able to follow the instructions and install the application on your device?_

Unfortunately, I was unable to follow the instructions and install the application on my device. The primary issue was that the code repository referenced in the instructions (https://github.com/cheapreats/ce.git) was not accessible. It appears that the repository is either private, has been deleted, or the URL provided is incorrect. Without access to the source code, I was unable to proceed with the cloning step or any subsequent setup steps outlined in the /05-developer-instructions.md file. Additionally, there was no deployed URL or alternative method provided in the documentation to access a pre-built version of the application, which further hindered my ability to install and test the application.

_* Did the application run without any errors?_

As I was unable to install or access the application due to the issues mentioned above, I could not test whether the application ran without errors. Without access to the code or a deployed instance of the application, it was impossible to evaluate its runtime behavior.

_* Any points that would have helped to improve this aspect?_

1. Verify that the GitHub repository (https://github.com/cheapreats/ce.git) is publicly accessible or provide clear instructions on how to gain access if it is private (e.g., by requesting access from a specific team member or using an access token). If the repository has been moved or deleted, update the documentation with the correct URL or provide an alternative method to obtain the source code.

2. Include a deployed URL or a pre-built version of the application (e.g., a hosted web app or downloadable mobile app) in the documentation. This would allow reviewers and users to test the application without needing to set up a local development environment, especially in cases where repository access is unavailable.

I think with these points, the team could significantly improve the accessibility and usability of their application for developers, reviewers, and end users alike.

### Product functionality:
_* How easy and accessible were the key features of the application?_

From a user’s standpoint, most of the core functionality in the file management flow is quite clear and approachable. Navigating to “Manage Documents,” selecting a tax year folder, and viewing the associated files all work in a logical sequence. Because the document structure follows a predictable folder-based approach (e.g., each year leading to a list of files), it’s easy for a user to understand the flow without additional explanations. Similarly, the displayed metadata like file names, sizes, and dates makes it straightforward to identify documents at a glance.

_* Highlight any bugs or major issues that you could identify_

Based on the demo video, when a user tries to add a new document, it doesn’t show up where they would expect it to appear. This makes it unclear whether the upload was successful, causing confusion and potentially undermining a user’s trust in the system. Without clear feedback that the file has been added and is visible, users may be left unsure if they need to re-upload their documents or if the feature is broken.

_* Is the UI of the application representative of a product similar to this project?_

The team for this project has completed and shown two major functionalities of the app. One is the file uploading and storage system and the other is a Networth graph that visually shows the users finance status. The file uploading and storage system has clear and intuitive UI like many other similar products. The project’s graph system is very similar to that in another finance management app, YNAB. Both projects have a tab navigator on the left of the webpage, and a large portion of the screen is distributed to the graph so that the graph becomes clear to see. In general, there is no major drawback in the UI design in the shown product. But there is still room for improvement. For example, the team may consider adding categories to each file in the file folders. Also, the Account page of the app has small font size and each button is separated by a long distance. That might make it difficult for users to read and understand.

_* What additional functionalities or improvements could result in a better product?_

To enhance the product, several additional functionalities and improvements could be implemented. Right now, only one file can be uploaded at a time and users cannot crate their own folders. Implementing those features (uploading many files at the same time and creating folders) would give more freedom to the users to manage their documents. Introducing advanced filtering and categorization would allow users to track expenses by specific categories, such as groceries or utilities, and analyze spending over different time periods. Implementing the goal-setting feature with a savings tracker could help users monitor their financial progress and stay motivated. Automated insights and alerts based on user behavior would provide valuable financial advice and spending notifications. Integrating the app with bank accounts and credit cards would offer real-time updates on financial status, further enhancing the app's accessibility and convenience.

### Project Documentation:
_* Was the project readme easy to follow and gives all the necessary details about the project?_

_* For a new user (such as yourself), how approachable and easy is it to read and follow the readme?_

_* Are there technical or major writing errors that prevents a good understanding or leads to confusion?_

_* Do you think there are gaps in the documentation or points that could have improved its quality?_

### Misc.:
_* Are there any other points that you want to comment on / give your feedback?_

_* These could be points that were not captured above, but you think will help to improve the product quality._
