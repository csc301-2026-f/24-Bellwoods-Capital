## Part 1 – Planning: 

## Problem Description:
Right now, the app sends the same default notifications to all users, which may not be effective. Some users may ignore them because they don’t feel relevant or timely. Some users may stop using the app, and there’s no way to bring them back in a personalized way.

## AI Enhancement
We can improve this by using AI to personalize notification messages and optimize their timing based on each user’s habits. The AI will:
1. Detect user engagement patterns and identify when and how often a user interacts with the app.
2. Send targeted messages. For example, if a previously active user stops using the app, AI can send personalized reminders to re-engage them. It may be able to analyze what part of the app the user likes more and if there is an update or new feature on that part, let the user know.
3. Schedule notifications smartly. Instead of sending random notifications, AI will analyze when a user typically opens the app and send reminders at those times for better engagement.
This makes notifications feel more personal, useful, and engaging rather than annoying.

## Criteria:
We need an AI model that can:
• Analyze user behavior to predict the best times to send notifications.
• Generate personalized message content based on past activity using an LLM.
• Easily integrate with our existing tech stack.





## Potential AI Models, Frameworks, and Libraries
We have a few options:
1. For Predicting User Behavior:
• Machine Learning Models (Decision Trees)
• Libraries: TensorFlow, Scikit-Learn, or similar libraries
• Alternative: Google Firebase Predictions (if it’s too challenging and we want a pre-built AI)
2. For Personalized Notifications:
• Natural Language Processing AI for better message wording
• Models: GPT-based models (OpenAI)
• Libraries: OpenAI API
Comparison of Different Options
1.Machine Learning Models
Pros
Customizable, lightweight, can predict user behavior well
Cons
Time consuming and challenging, requires training data, more setup
2.Google Firebase Predictions
Pros
Pre-built, easy integration, no need for training
Cons
Less flexibility, limited control over AI logic

3.GPT-based NLP (Hugging Face, OpenAI)
Pros
Can generate human-like personalized messages
Cons
Might be overkill for simple notification wording, API costs can be high.


## Integration & Feasibility
• Dataset Availability: We’ll need user interaction data. This can be collected from app logs. We might have to develop a system to record app logs.

• Performance Considerations: The models should run efficiently in the background without slowing down the app. If we pretrain the model on past data, we might be able to make it faster.

• Integration Plan: The AI can be connected to the notification system via an API that fetches user data, runs predictions, and schedules messages accordingly. 

• Ethical Considerations:
• Ensure privacy compliance. We have to make sure user data is securely stored.

• Avoid over-notifying users. We have to acknowledge that too many messages can be annoying.

• Ensure fairness. Our models should not send biased messages based on user demographics.

## Why This Feature is Necessary
• Improves User Retention: Users are more likely to return if notifications feel relevant to them.
• Enhances User Experience: Notifications won’t feel spammy or random.




## Part 2 – Impact Analysis

## Expected Improvements

Before AI Integration:
Reminder messages in notifications are static, therefore the users are likely to ignore them.
The notification messages are not adapted to the user’s schedule. The notification could probably interrupt the user by showing in the wrong time.
There could potentially be over-notification, which leads to user frustration.
 
## After AI Integration:
Optimized reminders, improving quest completion rates.
Adaptive notifications tailored to individual routines.
Reduced notification fatigue by sending messages at the right time.
 
## Advantages:
1. User Engagement and Retention
Increased Quest Completion: By having personalized, timely notifications, we expect to see an increase in participation rate.
Reduced Drop-off Rates: Users who feel the notifications are relevant to their schedule are more likely to pay attention to the notifications and quests, and are less likely to abandon the app.
More Active Users: Users will engage more frequently with more human notifications, improving the overall retention of the app.
 
2. Optimization and Scalability
Resource Optimization: AI-driven notifications reduce redundant reminders, lowering server load.
Scalability: The AI-driven notification system can be implemented without changing the base of the nor major performance degradation.
 
3. User Experience and Satisfaction
Less Intrusive Notifications: Users will receive fewer but more relevant reminders, improving satisfaction.
Personalized Experience: AI-driven customization creates a more engaging and meaningful app experience.
 
## Testing and Validation
A/B Testing can be used to compare engagement rates between AI-powered notifications and static reminders.
User Surveys is useful for gathering qualitative feedback on notification effectiveness.
Engagement Studies can monitor quest completion rates before and after AI deployment and analyze how the system is received.
Latency Analysis should ensure AI-based scheduling does not introduce significant delays.
 
## Trade-Offs
Increased Resource Usage: AI computations require more backend processing power.
Data Dependency: Model accuracy depends on the quantity and quality of the data collected.
User Privacy Concerns: Requires clear policies on data collection and user consent regarding AI application, especially related to monitoring.
