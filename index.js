import { createAgent, tool ,SystemMessage} from "langchain";
import * as z from "zod";
import { MemorySaver } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { RemoveMessage } from "@langchain/core/messages";


// 1. Create your GPT model
const llm = new ChatOpenAI({
  model: "gpt-4o",
  apiKey: process.env.OPENAI_API_KEY,
});
const mem = new MemorySaver();

// 2. Define tool
const getWeather = tool(
  (input) => `It's always sunny in ${input.city}!`,
  {
    name: "get_weather",
    description: "Get the weather for a given city",
    schema: z.object({
      city: z.string().describe("The city to get the weather for"),
    }),
  }
);
const getCatImages = tool(
  async (input) => {

    const response = await fetch(
      `https://api.thecatapi.com/v1/images/search?breed=${input.breed}`
    );
    const data = await response.json();

    return data.map((img) => img.url);
  },
  {
    name: "get_cat_images",
    description: "Fetch cute cat images from TheCatAPI",
    schema: z.object({
      breed: z.string().describe("The breed of cat images to fetch"),
    }),
  }
);
const getScoreByTeam = tool(
  (input) => `the score of ${input.team} is 100 ${input.year && "for the year"}`,
  {
    name: "get_score",
    description: "Get the score for a given team",
    schema: z.object({
      team: z.string().describe("The team to get the score for"),
      year: z.number().describe("The year of the game"),
    }),
  }
);

    
// 3. Create the agent with MODEL INSTANCE — NOT STRING
const agent = createAgent({
  model: llm,
  tools: [getWeather, getScoreByTeam, getCatImages],
  checkpointer: mem,
  prompt: (state, config) => {
        return [
        new SystemMessage(
            `You are a helpful assistant. Address the user as ${config.context?.userName}.`
        ),
        ...state.messages,
    ]
    }
});
const config1 = {
  configurable: { thread_id: "1" },
  context: { user_id: "1" },
};
const config2 = {
  configurable: { thread_id: "2" },
  context: { user_id: "1" },
};
// 4. Run the agent
console.log(
await agent.invoke(
    { messages: [{ role: "user", content: "i want score for team Maniacs for year 2025" }] },
    { configurable: { thread_id: "1" } },
    {
        context: {
        userName: "John Smith",
        },
    }
))


console.log(
await agent.invoke(
    { messages: [{ role: "user", content: "what is the weather of tokyo" }] },
    { configurable: { thread_id: "2" } }
)

);




console.log(
await agent.invoke(
    { messages: [{ role: "user", content: "what was it that i asked earlier" }] },
    { configurable: { thread_id: "2" } }
)

);

console.log(mem.getAllCheckpoints());
