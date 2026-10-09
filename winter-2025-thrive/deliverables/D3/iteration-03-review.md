# Team 19 Retrospective: Team Coders

## Iteration 01 - Review & Retrospect

 * When: 03/07/2025
 * Where: Online Zoom Meeting with Partner

## Process - Reflection

The team is doing a good job executing what the Product Owner is asking and ensuring his feedback is taken into account. Communication has been strong, with everyone contributing to the development process and staying engaged. We have been balancing fixing existing bugs while also implementing new features to keep the project moving forward. Additionally, we hold regular internal meetings and meetings with the Product Owner to ensure we are aligned on priorities and expectations.

#### Q1. What worked well

List **process-related** (i.e. team organization and how you work) decisions and actions that worked well.



1.	Dividing Work Based on Experience and Strengths
The most important decision we made was assigning tasks based on each team member’s expertise and preference. This allowed us to work more efficiently, as everyone focused on areas they were skilled in, so we have faster development cycles and few blockers. For example, those with strong UI/UX skills handle front-end design, while others with backend expertise work on the backend. This approach minimized the learning curve and ensured that tasks were completed on time.

2. Regular Internal and Product Owner Meetings
Holding consistent internal meetings and check-ins with the Product Owner kept everyone aligned on project goals. These meetings helped clarify priorities and address roadblocks early. This structured communication prevented misunderstandings and allowed us to only focus on features and bugs that matters most to our product owner.

3. Using Separate GitHub Branches for Each Person and Feature
Having separate GitHub branches per person and per feature helped us merge everything with minimal issues or conflicts. This structure allowed us to work on different parts of the project simultaneously without overwriting or messing up each other’s work. It also made reviewing and testing changes easier before merging them into the main (dev) branch, reducing the chances of breaking existing functionality.

Link: https://github.com/csc301-2025-s/project-19-bellwoods-capital

#### Q2. What did not work well

List **process-related** (i.e. team organization and how you work) decisions and actions that did not work well.

1. Development Environment Setup Took Too Long
We initially thought setting up the development environment would be a quick process, but it ended up taking much longer than expected. Issues like configuring dependencies, dealing with compatibility problems, and ensuring everyone had a working local setup caused delays. This slowed down our initial progress, and in hindsight, we should have accounted for setup time in our project timeline.

2. Inefficient Bug Reporting and Tracking
In the beginning, bug reports were informally communicated in chat messages or during meetings rather than being logged in a structured system. As a result, some issues were forgotten or duplicated, leading to inefficiencies. Implementing a formal bug-tracking system, where issues are categorized, assigned, and prioritized in a central location (like Jira or GitHub Issues), has helped improve this process.

#### Q3(a). Planned changes

List any **process-related** (i.e. team organization and/or how you work) changes you are planning to make (if there are any)

1. **Establish a Weekly Cross-Functional Small-Group Meeting**  
   - **Reason:**  
     Teams responsible for different parts of the app lack sufficient awareness of each other’s work, changes, and progress. A single weekly all-hands meeting isn’t enough for each subteam to clearly align and collaborate effectively.  
   - **Implementation:**  
     Hold a short 30-minute meeting every week with representatives from each subteam.

2. **Introduce a Two-Person Cross-Testing Process**  
   - **Reason:**  
     Since we do not have a dedicated testing group, testing typically occurs after development tasks are completed. Due to varied schedules, testing might not happen promptly. By pairing team members, each pair tests the other’s output, breaking large issues into smaller, more manageable parts. This approach ensures everyone takes responsibility and follows clear guidelines.  
   - **Implementation:**  
     Pair team members and have each pair test the other’s work output.

3. **Offer a More Tangible Demonstration to the Partner**  
   - **Reason:**  
     During each meeting with our partner, we often cannot fully deploy the latest version of our app. As a result, demonstrations rely heavily on videos or verbal descriptions, which is not ideal.  
   - **Implementation:**  
     Deploy the most recent app version and give a live demonstration.


#### Q3(b). Integration & Next steps
Briefly explain how you integrated the previously developed individuals components as one product (i.e. How did you be combine the code from 3 sub-repos previously created) and if/how the assignment was helpful or not helpful.

Since our current tasks, which are mainly bug fixing, are relatively small and scattered, we decided to use individual branches instead of subteam branches. We divided up the branches per person and feature, so it made integration easy since each person thoroughly tested their updates before merging. This approach minimized conflicts and ensured a smooth integration process. The assignment helped us organize our work better by reinforcing version control best practices.


## Q4. How was your product demo?

### **How did you prepare your demo?**
We prepared the demo by creating an **APK** version of the app to showcase the latest features and fixes. The team tested the build beforehand to ensure everything functioned correctly.

### **What did you manage to demo to your partner?**
We successfully demoed all the major fixes and improvements completed in the past two weeks, including:

1. **Bug Fixes and UI Improvements**
   - Removed the numeric description field and improved the quest input UI.
   - Fixed numeric input handling in `NewQuest.js` to prevent parsing errors.
   - Fixed bug where long journey titles caused display issues.
   - Improved loading times for contacts in the new chat option menu.
   - Fixed the "Dismiss Keyboard on Tap Outside" bug.

2. **New Features Implemented**
   - Implemented email/username login functionality with test coverage.
   - Added confirmation messages for removing a journey.
   - Improved performance and visuals of contact lists.
   - Added video tutorial library in the profile page.

### **Did your partner accept the features? Were there change requests?**
Yes, our partner, Robbie, accepted all the features and fixes that were demonstrated.
He provided pointers for future features and improvements that we should work on.
Robbie provided feedback and requested the following improvements for the future:

#### **1. Group Chat Improvements**
- Allow users to name a group chat when creating one.
- Add functionality to add or remove members from an existing group.

#### **2. More Intuitive Group Creation Flow**
- After clicking the "+" button, the group creation process should be more straightforward.
- The interface should be more intuitive to ensure users can easily create and manage group chats.

#### **3. Enhancements to Contact Management**
- Improve the process of adding friends to the app.
- Provide a clear and simple way to invite new users to Thrive.

### **What were your learnings through this process?**
Our team realized that merging PRs and finalizing an APK takes longer than expected, so we should allocate more time for this before the demo. In the future, we should test major features earlier in the cycle to avoid last-minute debugging. Additionally, having an efficient PR review process helps avoid integration issues before demos, ensuring a smoother workflow and a more polished final product.

