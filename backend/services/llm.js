
const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  timeout: 30000,
});

async function generate(messages) {
  const response = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL,
    messages,
    temperature: 0.2,
    max_completion_tokens: 700,
  });

  const answer = response.choices[0]?.message?.content;

  if (!answer) {
    throw new Error("Empty model response.");
  }

  return answer;
}

module.exports = { generate };
