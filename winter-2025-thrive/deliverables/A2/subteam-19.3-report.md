### Part 1.1

The Thrive app currently allows users to engage with predefined journeys and quests, track their progress, and submit feedback, but it lacks a mechanism to dynamically recommend new quests tailored to individual user preferences and behaviors. Users must manually browse and select quests from a broad pool, which may not align with their interests, past experiences, or mental health goals. This can lead to reduced engagement, as users may feel overwhelmed by options or uninspired by quests that don’t resonate with them. The problem is the absence of a personalized recommendation system that suggests quests based on a user’s completed quests, feedback, and interaction history.

By integrating an AI-driven recommendation system, we can enhance the Thrive app through prediction and personalization. The system will predict which quests a user is likely to enjoy or benefit from by analyzing patterns in their completed quests (e.g., tags, difficulty, estimated time, feedback ratings) and historical engagement data. Recommendations will be tailored to each user’s unique profile, improving relevance and satisfaction. For instance, a user who frequently completes mindfulness quests with high feeling ratings could be recommended similar quests, while someone who prefers quick, low-difficulty tasks might receive suggestions aligned with those preferences.

This feature aligns with the app’s goal of fostering user engagement and mental well-being by making the experience more intuitive and rewarding. It builds on existing models like *UserTagScore* and *QuestFeedback* (from the partner handoff document) to deliver a seamless, user-centric improvement.

### Part 1.2

#### Criteria for choosing an AI model in Thrive 

The choice of an AI recommendation model for Thrive must consider three critical factors. First, the model must handle sparse interaction data effectively, as users typically complete only a small fraction of available quests and many new users start with no history. Second, the system requires fast prediction times (under 100ms) to serve real-time recommendations to 100,000 users across 1,000 quests. Third, given the sensitive nature of mental health data, the model must prioritize privacy while providing explainable recommendations to maintain user trust and therapeutic value.


#### AI models, frameworks, and libraries

Model: Matrix Factorization
Library: SVD in Surprise library

Core Concept”
The model predicts how a user will rate a quest by decomposing the user-quest rating matrix into two lower-dimensional matrices. For example, if User A rated "Morning Meditation" as 4.5, this information helps predict their rating for "Evening Mindfulness."

Loss Function:
We minimize the squared difference between predicted and actual ratings, plus regularization terms:
Loss = Σ(actual_rating - predicted_rating)² + λ(||user_factors||² + ||quest_factors||² + user_bias² + quest_bias²)
For example, if we predict User A will rate "Evening Mindfulness" as 4.2 when they actually rated it 4.5, this contributes (4.5 - 4.2)² to the loss.

Regularization:
We add λ(||factors||² + bias²) terms to prevent overfitting. This stops the model from putting too much weight on any single factor or bias, especially for users/quests with few ratings.

Implementation with Surprise:
from surprise import SVD
model = SVD(n_factors=100, reg_all=0.02, lr_all=0.005)
"""
n_factors: Number of latent dimensions
reg_all: Regularization strength
lr_all: Learning rate for gradient descent
"""

Training:
Calculate prediction error
Update biases and factors in the opposite direction of gradients
Apply regularization penalties

#### Compare alternatives 

This analysis evaluates three recommendation system approaches: Matrix Factorization (MF) using Surprise, Neural Collaborative Filtering (NCF) with PyTorch, and Content-Based Filtering using scikit-learn.

Matrix Factorization requires only user-item-rating triples and handles sparse data well, making it immediately implementable with small amounts of data, which fits Thrive, which do not have a massive user database. NCF demands substantially larger datasets (\~1M+ ratings) and GPU infrastructure for effective training. Content-based filtering requires rich item features and a robust feature engineering pipeline, increasing initial development complexity.

Memory requirements scale linearly with users and items for MF (100MB for 100K users), while NCF demands additional GPU memory. Content-based models scale with feature dimensionality rather than user count.

MF integrates seamlessly with our Python-based stack through Surprise, offering straightforward serialization and deployment. NCF requires additional PyTorch infrastructure and GPU deployment considerations. Content-based approaches need feature processing pipelines but integrate well with existing scikit-learn workflows.

The most suitable framework is Matrix Factorization using Surprise as the primary solution due to its balanced performance characteristics, minimal infrastructure requirements, and immediate feasibility with existing data. This approach offers the best compromise between implementation complexity and prediction quality.


#### Datasets required

It only requires users’ ratings to the quests, which will serve as the sample data. Based on these data, the latent factors of both the users and the items will be automatically evaluated


#### Data preprocessing, bias mitigation and ethical consideration strategies

These are some mitigation strategies

- Rating normalization (scale to \[0,1] or z-score)
- Handling missing values and implicit feedback
- User-item interaction thresholds (remove users/items with <5 interactions)
- Cross-validation for hyperparameter tuning, which is provided by the Surprise library


#### Necessity of the feature

The feature directly addresses user engagement by replacing manual quest browsing with AI-driven recommendations based on completion history, feedback, and behavior patterns. This aligns with Thrive's goal of providing personalized mental health support while leveraging existing data (UserTagScore, QuestFeedback) to enhance user experience and maintain engagement through relevant, tailored content delivery.


---

### Part 2

#### How the Product or Process Will Get Improved Before and With AI Integration

Currently, users rely on static journey structures or manual exploration to find quests. The recommendation algorithm mentioned in the partner handoff document uses basic weights (e.g., *feeling_weight*, *quest_rating_weight*) but lacks detailed personalization beyond tag scores and survey answers. This approach limits the app’s ability to adapt to individual user preferences over time, potentially leading to disengagement if users don’t find quests that suit their evolving needs. The process is also inefficient, as users must sift through irrelevant options, reducing the app’s effectiveness in supporting mental health progress.

The AI-driven recommendation system will dynamically suggest quests based on a user’s completed quests, feedback (e.g., *Quest_rating*, *Feeling_rating* from *QuestFeedback*), and behavioral data (e.g., frequency of quest completion, preferred difficulty levels). For example, a user who consistently rates quests tagged “meditation” highly and completes them quickly might receive recommendations for advanced meditation quests or related tags like “relaxation” or “focus.” In contrast, a user with a streak of completing short, easy quests (tracked via *Streaks*) could be suggested similar low-effort tasks to maintain momentum.

This shift transforms the app from a static tool into an adaptive companion, increasing user satisfaction, retention, and the likelihood of achieving mental health goals. It also enhances the utility of existing features like the *Playlist* tab by auto-populating it with relevant quests, reducing manual effort.

#### How the Improvement Can Be Tested

To evaluate the success of this AI-driven recommendation system, we can use the following methods:

- **Accuracy Evaluation**: Measure the precision and recall of recommendations by comparing predicted quests (those the model suggests) to quests users actually complete and rate highly. For instance, if the system recommends five quests and the user completes three with positive feedback, we can assess its effectiveness.
- **A/B Testing**: Deploy the recommendation system to a subset of users (Group A) while keeping the current system for Group B. Track metrics like:
  - *Engagement*: Number of quests completed per user over a set period (e.g., one month).
  - *Retention*: Percentage of users who return to the app weekly.
  - *Satisfaction*: Average *Feeling_rating* and *Quest_rating* from *QuestFeedback* for recommended vs. non-recommended quests.
- **User Feedback**: Add a simple post-recommendation survey (e.g., “Did this quest suit you? Yes/No”) to gather qualitative data, leveraging the existing *Survey* model.
- **Unit Tests**: Validate the recommendation algorithm’s logic by testing it with mock user data (e.g., predefined *QuestLog* and *UserTagScore* entries) to ensure it outputs expected results under various scenarios.

Success would be defined by a statistically significant increase in engagement (e.g., 20% more quests completed) and satisfaction (e.g., 10% higher average ratings) compared to the baseline.

#### Trade-offs

Although having tailored recommendations might increase the user engagement, calculating recommendations in real-time may introduce slight delays when loading the *DailyQuestScreen* or *Playlist* tab, especially for users with extensive histories. This could be mitigated by precomputing recommendations offline and caching them, though it requires additional server resources. As well, training and running the AI model will increase computational demand, potentially raising hosting costs. A lightweight model or periodic retraining could balance this. The upside to AI integration however, is a more tailored experience, potentially outweighing minor latency. However, if recommendations are inaccurate (e.g., due to insufficient data early on), users might distrust the system. This can be addressed by starting with simple rule-based fallbacks (e.g., tag matching) until enough data is collected. As well, there are ethical considerations to raise when using detailed user data (e.g., *QuestFeedback*, *UserMeta*). To maintain trust, we can employ transparent consent and anonymization strategies.
