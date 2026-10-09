## Problem Description

We are attempting to flesh out the chat component of our app, increasing the ways in which the user can leverage this functionality to meet their happiness goals. Currently, the user can only talk with Thrive members and invite others to the app. We believe that adding an AI component to the app can enhance the user experience as they can brainstorm ideas with a chatbot, sharing their goals and current situation. The app will have access to the user’s quest history and thus have a starting point to provide suggestions to the user.

Thrive allows users to create quests, but it is often difficult to find meaningful quests or come up with your own ideas to share with others. The chatbot will help come up with quests, following the format set by the app (title, description, duration etc.) that meet the user’s thought process that they can then follow themselves and also share with others. This will also give the user a personalized experience and ensure that if existing quests don’t suit the user, they can still find more to work with.


## Key Criteria

### User Experience and Engagement
- The chatbot should be easy to use and provide relevant, personalized quest recommendations.  
- The chatbot should maintain a friendly tone, acting as both a servant and a guide to help users with app usage, quest completion, and quest creation.

### Integration with Current Tech Stack
- Must be compatible with all existing technology in our stack.

### Maintenance Cost
- Should not incur excessive additional costs, including fees for calling third-party APIs, etc.

---

## AI Model, Framework, and Library
- **LLM** options such as different versions of GPT (via API).  
- **Third-party tools** like Chatbase.

---

## Comparison of Different Choices and Ways to Implement

### 1. Train Our Own Model
- **Pros**: We could potentially tailor the model exactly to our app’s quests and well-being data.  
- **Cons**:  
  - We do not have a large, easily accessible dataset directly related to our app’s functionalities.  
  - Training a custom model is time-consuming.  
  - There is a high risk of lower accuracy and slow performance if not done professionally.  
  - The team has no experience deploying LLMs and creating APIs for them; this is risky.

### 2. Use Third-Party Tools (e.g., Chatbase)
- **Chatbase** is built on OpenAI’s public API and allows us to refine a model with our data.  
- **Advantages**:  
  - Less time-consuming; a refined model does not need too much data.  
  - Chatbase provides its own API for the refined model, making it easy to integrate.  
  - Performance is reliable since it leverages stable, well-tested technology.  
- **Integration**:  
  - Chatbase’s API can be called by our system to use the refined model.  
  - We only need to build a frontend interface for the chatbot, so integration is straightforward.

---

## Data Preprocessing, Bias Mitigation, and Ethical Considerations

### Preprocessing
- Sanitize user-provided text (e.g., remove personal identifiers, ensure consistent formatting).  
- Integrate well-being domain knowledge, label or categorize content as needed for structured recommendations.

### Bias & Ethical Concerns
- Large language models can exhibit biases. Include a moderation or content filter to avoid harmful or inappropriate responses—especially vital for mental health or well-being contexts.  
- Provide disclaimers that the chatbot is not a replacement for professional advice if user queries require deeper or clinical insight.

### User Data & Privacy
- Adhere to data privacy regulations (e.g., GDPR).  
- Store only necessary user information, anonymize where possible, and ensure secure data handling.

---

## Why This Feature Is Necessary and How It Aligns with the Project’s Goals

As an app designed to help people enhance their sense of well-being, it is crucial to maintain a people-first approach in every feature and interface, ensuring that users feel warmth and happiness. A chatbot that automatically provides personalized quest recommendations and other guidance essentially enables users to make more effective use of the app and better integrate into its community—an important pathway toward achieving greater happiness.

At the same time, its necessity lies in how significantly it simplifies the process of finding the right quests, thereby vastly improving the user experience and exerting a powerful positive influence on the app’s overall appeal.


### Impact Analysis 
Integrating an AI powered chatbot into the quest creation will significantly enhance user engagement, efficiency, and personalization within the app. Currently, users may struggle to come up with meaningful quest ideas, and the manual input process may feel overwhelming resulting in inconsistent quest quality and lower participation. The process is entirely user-driven, making it time consuming and prone to inconsistency in quest quality. By introducing AI assistance, the chatbot will provide users with real time suggestions based on their past quest history and preferences, helping them brainstorm ideas with ease. This will streamline the quest creation process, ensuring that users receive structured guidance while maintaining creative freedom.

The improvement from this new feature can be evaluated through A/B testing, where we compare quest creation times, user satisfaction, and engagement levels between the existing manual process and the AI assisted process. Additionally, user feedback surveys will provide qualitative insights into whether the chatbot generated quests that are useful and relevant. Another key metric to test the improvement is quest completion rates. If AI generated quests are more structured and engaging, users may be more likely to follow through and complete them. 

While this AI driven improvement offers clear advantages, there are some trade offs to consider. Introducing AI generated suggestions may reduce the level of user autonomy, as some users might feel constrained by pre generated ideas. There is also a potential increase in computational costs, as running the chatbot in real time will require additional resources. 

Overall, this AI chatbot integration will streamline the quest creation process, making it more intuitive and user friendly. 
