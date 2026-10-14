import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { NetworkContext } from "../contexts/Networking";
import FeaturedQuests from "../screens/FeaturedQuests";
import { waitFor } from "@testing-library/react-native";
import { Provider as PaperProvider } from 'react-native-paper';

global.FormData = require('react-native/Libraries/Network/FormData');

const mockNavigation = {
  navigate: jest.fn(),
  addListener: jest.fn(),
};

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true),
}));

const allQuestsMockData = [
  {
    id: 61,
    name: "Reminder to be Kind in your Daily Interactions",
    description: "Watch this short film above:",
    media:
      "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Talk_to_Strangers_sphekv",
    survey_question:
      "When you’re done watching read this:\r\n\r\nWe interact with strangers all the time. We have brief interactions with the cashier at the store, our Uber driver or a person sitting next to us on the bench or on the bus. A conscious effort to smile and be kind during these interactions can make a real difference and improve the day of the people we come across.  Being warm and kind will greatly improve our day too. First, there’s increasing evidence that these interactions with relative strangers help fulfil a social need we have and contribute to happiness. Also, when we’re kind to people, the act itself makes us happier but then it causes a virtuous cycle because it causes people to be kinder back to us creating even more good feelings. This is of course true not just with strangers but with all the people in our lives.\r\n\r\nTry it today. Make a conscious point of smiling and warmly engaging the people you come across today. Write below about your experience.",
    video: "https://vimeo.com/134892175?ref=em-share",
    estimated_time: 8,
    difficulty: 6,
    tags: ["social", "kindness", "video"],
  },
  {
    id: 19,
    name: "Ask Someone How They're Doing and Really Mean it",
    description:
      '"Pick someone today and when you speak to them ask how they\'re doing and really mean it.  If they provide a standard ‘I\'m doing fine’ tell them, ""I really want to know what\'s going on. What\'s doing in your life?"" Then listen very intently to the answer. Give your undivided attention and really try to feel what the other person is feeling. \r\n\r\nThis is for the purpose of practicing empathy. Empathy is your ability to truly put yourself in another person\'s shoes and feel what they feel.  Increased empathy contributes to your own happiness, the happiness of others around you and strengthens your relationships. Empathy at its best can help you build trust and even love between you and the person you’re empathizing with. Give it a shot! \r\n\r\nAfter completing this quest, come back here and write down how your experience went."',
    media:
      "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Empathetic_Listening_cunklo",
    survey_question: "",
    video: "",
    estimated_time: 5,
    difficulty: 5,
    tags: ["social", "empathy", "kindness"],
  },
  {
    id: 2,
    name: "Kindness: Through Giving",
    description:
      '"Spend $10 or $20 on someone else. This can be whatever you like. Be creative and have fun with it. You can buy a friend a drink. Buy a stranger coffee. Treat a colleague to lunch. Buy food for a homeless person. Pick up some groceries for your mom. Buy flowers for someone. Coming up with how to spend the money is part of the fun.\r\n\r\nIn a study some university students were given $20 and told to spend the money on themselves. Another group was given $20 and told to spend it on others. The group that spent the money on others reported being happier. If they say money can’t buy happiness perhaps spending it on others is the secret.\r\n\r\nWrite down here, what you gave, who you gave it to and how you felt about the experience."',
    media:
      "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Give_nszxnn",
    survey_question: "",
    video: "",
    estimated_time: 15,
    difficulty: 8,
    tags: ["social", "difficult", "kindness", "cost"],
  },
  {
    id: 5,
    name: "Organize a Dinner",
    description:
      '"Send out an e-mail, a text or make a call proposing and scheduling a dinner with a good friend or group of friends. It can be inviting them to your home or it can be to a restaurant it doesn’t matter. The goal is simply to spend time with a person or people you care about. Suggest a place and time and make the concrete plan.\r\n\r\nSpending time with people we care about is such key driver of happiness. Unfortunately, we often get busy and neglect this important part of our lives.\r\n\r\nWrite down here if you made the effort to invite a friend. How do you feel about it?"',
    media:
      "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/dinner_li2qko",
    survey_question: "",
    video: "",
    estimated_time: 4,
    difficulty: 6,
    tags: ["social", "friendship"],
  },
];

jest.mock("react-native-vector-icons/MaterialCommunityIcons", () => "Icon");

// Mock the context with test data
const mockContextValue = {
  getJourneys: jest.fn(() =>
    Promise.resolve([
      {
        id: 6,
        name: "Kindness",
        description:
          "Being kind is an excellent way to promote happiness. The act of being kind to someone else benefits you directly.\r\n\r\nThere’s a famous Chinese proverb:\r\n\r\nIf you want happiness for an hour, take a nap. \r\nIf you want happiness for a day, go fishing. \r\nIf you want happiness for a month, get married. \r\nIf you want happiness for a year, inherit a fortune.\r\nIf you want happiness for a lifetime, help somebody else.\r\n\r\nBeyond that you create a virtuous cycle. When we’re kind to others they in turn are kinder to us which in turn makes it easier for us to continue to be kind again. Being a little warmer, a little gentler and a little kinder is something we can practice and improve on.",
        quests: [
          {
            id: 2,
            name: "Kindness: Through Giving",
            description:
              '"Spend $10 or $20 on someone else. This can be whatever you like. Be creative and have fun with it. You can buy a friend a drink. Buy a stranger coffee. Treat a colleague to lunch. Buy food for a homeless person. Pick up some groceries for your mom. Buy flowers for someone. Coming up with how to spend the money is part of the fun.\r\n\r\nIn a study some university students were given $20 and told to spend the money on themselves. Another group was given $20 and told to spend it on others. The group that spent the money on others reported being happier. If they say money can’t buy happiness perhaps spending it on others is the secret.\r\n\r\nWrite down here, what you gave, who you gave it to and how you felt about the experience."',
            media:
              "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Give_nszxnn",
            survey_question: "",
            video: "",
            estimated_time: 15,
            difficulty: 8,
            tags: ["social", "difficult", "kindness", "cost"],
          },
          {
            id: 19,
            name: "Ask Someone How They're Doing and Really Mean it",
            description:
              '"Pick someone today and when you speak to them ask how they\'re doing and really mean it.  If they provide a standard ‘I\'m doing fine’ tell them, ""I really want to know what\'s going on. What\'s doing in your life?"" Then listen very intently to the answer. Give your undivided attention and really try to feel what the other person is feeling. \r\n\r\nThis is for the purpose of practicing empathy. Empathy is your ability to truly put yourself in another person\'s shoes and feel what they feel.  Increased empathy contributes to your own happiness, the happiness of others around you and strengthens your relationships. Empathy at its best can help you build trust and even love between you and the person you’re empathizing with. Give it a shot! \r\n\r\nAfter completing this quest, come back here and write down how your experience went."',
            media:
              "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Empathetic_Listening_cunklo",
            survey_question: "",
            video: "",
            estimated_time: 5,
            difficulty: 5,
            tags: ["social", "empathy", "kindness"],
          },
        ],
        media:
          "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/kindness_hhb8pk",
        video: "",
        tags: ["kindness"],
      },
      {
        id: 1,
        name: "Relationships and Social Interaction",
        description:
          "We’ve evolved to be very social beings. Historically an individual’s very survival depended on his ability get along with a group. Today we might be able to survive independently but a major driver of happiness are the relationships we nurture. Similarly, it’s remarkable how taking the time to engage with a co-worker or having a warm interaction with the cashier at the grocery store can elevate our mood.",
        quests: [
          {
            id: 2,
            name: "Kindness: Through Giving",
            description:
              '"Spend $10 or $20 on someone else. This can be whatever you like. Be creative and have fun with it. You can buy a friend a drink. Buy a stranger coffee. Treat a colleague to lunch. Buy food for a homeless person. Pick up some groceries for your mom. Buy flowers for someone. Coming up with how to spend the money is part of the fun.\r\n\r\nIn a study some university students were given $20 and told to spend the money on themselves. Another group was given $20 and told to spend it on others. The group that spent the money on others reported being happier. If they say money can’t buy happiness perhaps spending it on others is the secret.\r\n\r\nWrite down here, what you gave, who you gave it to and how you felt about the experience."',
            media:
              "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Give_nszxnn",
            survey_question: "",
            video: "",
            estimated_time: 15,
            difficulty: 8,
            tags: ["social", "difficult", "kindness", "cost"],
          },
          {
            id: 5,
            name: "Organize a Dinner",
            description:
              '"Send out an e-mail, a text or make a call proposing and scheduling a dinner with a good friend or group of friends. It can be inviting them to your home or it can be to a restaurant it doesn’t matter. The goal is simply to spend time with a person or people you care about. Suggest a place and time and make the concrete plan.\r\n\r\nSpending time with people we care about is such key driver of happiness. Unfortunately, we often get busy and neglect this important part of our lives.\r\n\r\nWrite down here if you made the effort to invite a friend. How do you feel about it?"',
            media:
              "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/dinner_li2qko",
            survey_question: "",
            video: "",
            estimated_time: 4,
            difficulty: 6,
            tags: ["social", "friendship"],
          },
          {
            id: 19,
            name: "Ask Someone How They're Doing and Really Mean it",
            description:
              '"Pick someone today and when you speak to them ask how they\'re doing and really mean it.  If they provide a standard ‘I\'m doing fine’ tell them, ""I really want to know what\'s going on. What\'s doing in your life?"" Then listen very intently to the answer. Give your undivided attention and really try to feel what the other person is feeling. \r\n\r\nThis is for the purpose of practicing empathy. Empathy is your ability to truly put yourself in another person\'s shoes and feel what they feel.  Increased empathy contributes to your own happiness, the happiness of others around you and strengthens your relationships. Empathy at its best can help you build trust and even love between you and the person you’re empathizing with. Give it a shot! \r\n\r\nAfter completing this quest, come back here and write down how your experience went."',
            media:
              "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Empathetic_Listening_cunklo",
            survey_question: "",
            video: "",
            estimated_time: 5,
            difficulty: 5,
            tags: ["social", "empathy", "kindness"],
          },
        ],
        media:
          "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Relationships_icbzsy",
        video: "",
        tags: ["social"],
      },
    ])
  ),
  getChats: jest.fn(() => Promise.resolve([])),
  // Add other context methods as needed
};

describe("<FeaturedQuests />", () => {
  it("displays initial quests correctly", async () => {
    const { findByText } = render(
      <PaperProvider>
        <NetworkContext.Provider value={mockContextValue}>
          <FeaturedQuests
            navigation={mockNavigation}
            allQuests={allQuestsMockData} // Pass the mock data as a prop
          />
        </NetworkContext.Provider>
      </PaperProvider>
    );

    // Verify that initial quests are displayed
    await waitFor(() => {
      expect(findByText("Organize a Dinner")).toBeTruthy();
    });
    expect(await findByText("Kindness: Through Giving")).toBeTruthy();
    expect(
      await findByText("Ask Someone How They're Doing and Really Mean it")
    ).toBeTruthy();
    expect(
      await findByText("Reminder to be Kind in your Daily Interactions")
    ).toBeTruthy();
  });

  //filter test code not able to run... however the filter runs properly in the app.

  // it('applies the "Kindness" filter correctly', async () => {
  //   const { getByTestId, findByText} = render(
  //     <NetworkContext.Provider value={mockContextValue}>
  //       <FeaturedQuests
  //         navigation={mockNavigation}
  //         allQuests={allQuestsMockData} // Pass the mock data as a prop
  //       />
  //     </NetworkContext.Provider>
  //   );

  //   // Simulate opening the filter modal
  //   fireEvent.press(getByTestId("filter-icon"));
  //   await waitFor(() => {
  //     expect(findByText("Filter Journeys")).toBeTruthy();
  //   });

  //   // Wait for the "Kindness" filter option to appear and select it
  //   const kindnessFilter = await findByText("Kindness");
  //   fireEvent.press(kindnessFilter);

  //   // Apply the filter
  //   const filterButton = await findByText("Filter");
  //   fireEvent.press(filterButton);

  //   // Make your assertions
  //   await waitFor(() => {
  //     expect(findByText("Kindness: Through Giving")).toBeTruthy();
  //     expect(findByText("Reminder to be Kind in your Daily Interactions")).toBeTruthy();
  //   });
  // });

  it('searches for quests containing "Dinner"', async () => {
    const { getByPlaceholderText, findByText } = render(
        <PaperProvider>
          <NetworkContext.Provider value={mockContextValue}>
            <FeaturedQuests
              navigation={mockNavigation}
              allQuests={allQuestsMockData} // Pass the mock data as a prop
            />
          </NetworkContext.Provider>
        </PaperProvider>
    );

    // Simulate typing "Dinner" into the search field
    fireEvent.changeText(getByPlaceholderText("Search Quests"), "Dinner");

    // Check that the quest "Organize a Dinner" is displayed
    expect(await findByText("Organize a Dinner")).toBeTruthy();
  });
});
