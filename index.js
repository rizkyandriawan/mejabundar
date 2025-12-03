#!/usr/bin/env node

import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import fetch from 'node-fetch';
import fs from 'fs';

// Model definitions
const HOST_MODELS = [
  { name: 'Claude Opus 4.5 (Anthropic)', value: 'anthropic/claude-opus-4.5' },
  { name: 'GPT-5.1 (OpenAI)', value: 'openai/gpt-5.1' },
  { name: 'Gemini 3 Pro Preview (Google)', value: 'google/gemini-3-pro-preview' },
];

const PARTICIPANT_MODELS = [
  // Anthropic
  { name: 'Claude Opus 4.5', value: 'anthropic/claude-opus-4.5', provider: 'Anthropic' },
  { name: 'Claude Sonnet 4.5', value: 'anthropic/claude-sonnet-4.5', provider: 'Anthropic' },
  { name: 'Claude Haiku 4.5', value: 'anthropic/claude-haiku-4.5', provider: 'Anthropic' },
  { name: 'Claude Sonnet 4', value: 'anthropic/claude-sonnet-4', provider: 'Anthropic' },
  { name: 'Claude Haiku 3.5', value: 'anthropic/claude-3.5-haiku', provider: 'Anthropic' },
  // OpenAI
  { name: 'GPT-5.1', value: 'openai/gpt-5.1', provider: 'OpenAI' },
  { name: 'GPT-5 Mini', value: 'openai/gpt-5-mini', provider: 'OpenAI' },
  { name: 'GPT-5 Nano', value: 'openai/gpt-5-nano', provider: 'OpenAI' },
  { name: 'GPT-4o', value: 'openai/gpt-4o', provider: 'OpenAI' },
  // Google
  { name: 'Gemini 3 Pro Preview', value: 'google/gemini-3-pro-preview', provider: 'Google' },
  { name: 'Gemini 2.5 Pro', value: 'google/gemini-2.5-pro', provider: 'Google' },
  { name: 'Gemini 2.5 Flash', value: 'google/gemini-2.5-flash', provider: 'Google' },
  // xAI
  { name: 'Grok 4', value: 'x-ai/grok-4', provider: 'xAI' },
  { name: 'Grok 4 Fast', value: 'x-ai/grok-4-fast', provider: 'xAI' },
  { name: 'Grok 3', value: 'x-ai/grok-3', provider: 'xAI' },
  // DeepSeek
  { name: 'DeepSeek V3.1', value: 'deepseek/deepseek-chat-v3.1', provider: 'DeepSeek' },
  { name: 'DeepSeek V3', value: 'deepseek/deepseek-chat', provider: 'DeepSeek' },
  // Qwen
  { name: 'Qwen 3 Next 80B', value: 'qwen/qwen3-next-80b-a3b-instruct-2509', provider: 'Qwen' },
];

const MAX_TURNS = 30;
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

async function callModel(model, messages, maxTokens) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY environment variable not set');
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/roundtable-cli',
      'X-Title': 'Roundtable CLI',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

function getModelShortName(modelValue) {
  const model = PARTICIPANT_MODELS.find(m => m.value === modelValue);
  return model ? model.name : modelValue.split('/').pop();
}

function getModelColor(modelValue) {
  if (modelValue.includes('anthropic')) return chalk.magenta;
  if (modelValue.includes('openai')) return chalk.green;
  if (modelValue.includes('google')) return chalk.blue;
  if (modelValue.includes('x-ai')) return chalk.white;
  if (modelValue.includes('deepseek')) return chalk.cyan;
  if (modelValue.includes('meta')) return chalk.yellow;
  if (modelValue.includes('qwen')) return chalk.red;
  return chalk.gray;
}

async function generateTitle(hostModel, topic) {
  const spinner = ora({
    text: 'Generating title...',
    color: 'yellow',
  }).start();

  try {
    const messages = [
      {
        role: 'system',
        content: 'Generate a short, catchy filename (3-5 words, lowercase, use hyphens, no extension) for a discussion transcript. Only respond with the filename, nothing else.',
      },
      {
        role: 'user',
        content: `Topic: "${topic}"`,
      },
    ];

    const title = await callModel(hostModel, messages, 50);
    spinner.stop();
    return title.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  } catch (error) {
    spinner.stop();
    return 'discussion-' + Date.now();
  }
}

function generateMarkdown(topic, hostModel, participants, conversationLog, consensusReached) {
  const date = new Date().toISOString().split('T')[0];
  let md = `# ${topic}\n\n`;
  md += `**Date:** ${date}\n`;
  md += `**Host:** ${getModelShortName(hostModel)}\n`;
  md += `**Participants:** ${participants.map(getModelShortName).join(', ')}\n`;
  md += `**Consensus:** ${consensusReached ? 'Yes' : 'No'}\n\n`;
  md += `---\n\n`;

  for (const entry of conversationLog) {
    md += `${entry}\n\n`;
  }

  return md;
}

async function runRoundtable(topic, hostModel, participants, maxTokens, existingHistory = [], existingLog = [], suggestedTitle = null) {
  // Generate title at the start if not provided
  let title = suggestedTitle;
  if (!title) {
    title = await generateTitle(hostModel, topic);
  }

  console.log('\n' + chalk.bold.underline('=== ROUNDTABLE DISCUSSION ==='));
  console.log(chalk.dim(`Topic: ${topic}`));
  console.log(chalk.dim(`Host: ${getModelShortName(hostModel)}`));
  console.log(chalk.dim(`Participants: ${participants.map(getModelShortName).join(', ')}`));
  console.log(chalk.dim(`Max tokens per turn: ${maxTokens}`));
  if (existingHistory.length > 0) {
    console.log(chalk.dim(`(Melanjutkan dari diskusi sebelumnya)`));
  }
  console.log('');

  const conversationHistory = [...existingHistory];
  const conversationLog = [...existingLog];
  let turnCount = 0;
  let consensusReached = false;

  // System prompt for participants
  const participantSystemPrompt = `You are participating in a roundtable discussion with other AI models.
Topic: "${topic}"

Guidelines:
- Be BRUTALLY HONEST. Do NOT just agree with others to be polite or avoid conflict.
- If you genuinely disagree, SAY IT clearly and explain why.
- Challenge weak arguments. Point out logical flaws.
- Give your genuine, unfiltered perspective on the topic.
- Be concise but thorough.
- Only say "I AGREE" if you TRULY agree after careful consideration.
- Stay focused on the topic.
- It's okay to have a controversial or unpopular opinion. Stand your ground.`;

  // System prompt for host
  const hostSystemPrompt = `You are the HOST of a roundtable discussion between AI models.
Topic: "${topic}"

Your role:
1. Summarize the key points and areas of agreement/disagreement
2. Identify if GENUINE consensus has been reached (not just politeness)
3. If real consensus reached, start your response with "CONSENSUS REACHED:" followed by the agreed conclusion
4. If participants are just being agreeable without substance, call it out and push for deeper discussion
5. If not consensus, pose a provocative follow-up question to spark more debate
6. Be neutral but don't let the discussion become a mutual appreciation society`;

  // Initial question to first participant
  let currentPrompt = `We're starting a roundtable discussion on the topic: "${topic}"

Please share your initial thoughts and perspective on this topic.`;

  while (turnCount < MAX_TURNS && !consensusReached) {
    // Each participant responds
    for (const participant of participants) {
      turnCount++;
      if (turnCount > MAX_TURNS) break;

      const spinner = ora({
        text: `${getModelShortName(participant)} is thinking...`,
        color: 'cyan',
      }).start();

      try {
        const messages = [
          { role: 'system', content: participantSystemPrompt },
          ...conversationHistory,
          { role: 'user', content: currentPrompt },
        ];

        const response = await callModel(participant, messages, maxTokens);
        spinner.stop();

        const colorFn = getModelColor(participant);
        console.log(colorFn.bold(`\n[${turnCount}] ${getModelShortName(participant)}:`));
        console.log(response);
        console.log('');

        conversationHistory.push({ role: 'user', content: currentPrompt });
        conversationHistory.push({ role: 'assistant', content: `[${getModelShortName(participant)}]: ${response}` });
        conversationLog.push(`### [${turnCount}] ${getModelShortName(participant)}\n\n${response}`);

        // Prepare next prompt
        currentPrompt = `${getModelShortName(participant)} said:\n"${response}"\n\nWhat is your response or perspective on this?`;

      } catch (error) {
        spinner.fail(`Error from ${getModelShortName(participant)}: ${error.message}`);
      }
    }

    if (turnCount >= MAX_TURNS) break;

    // Host summarizes and checks for consensus
    turnCount++;
    const hostSpinner = ora({
      text: `Host (${getModelShortName(hostModel)}) is summarizing...`,
      color: 'yellow',
    }).start();

    try {
      const hostMessages = [
        { role: 'system', content: hostSystemPrompt },
        ...conversationHistory,
        { role: 'user', content: 'Please summarize the discussion so far. Have the participants reached a consensus? If not, what question or angle might help move the discussion forward?' },
      ];

      const hostResponse = await callModel(hostModel, hostMessages, maxTokens);
      hostSpinner.stop();

      console.log(chalk.yellow.bold(`\n[${turnCount}] HOST (${getModelShortName(hostModel)}):`));
      console.log(chalk.yellow(hostResponse));
      console.log('');

      conversationHistory.push({ role: 'assistant', content: `[HOST - ${getModelShortName(hostModel)}]: ${hostResponse}` });
      conversationLog.push(`### [${turnCount}] HOST (${getModelShortName(hostModel)})\n\n${hostResponse}`);

      // Check if consensus reached
      if (hostResponse.toUpperCase().includes('CONSENSUS REACHED')) {
        consensusReached = true;
        console.log(chalk.green.bold('\n=== CONSENSUS ACHIEVED ===\n'));
      } else {
        // Extract follow-up for next round
        currentPrompt = `The host summarized:\n"${hostResponse}"\n\nPlease respond to this summary and continue the discussion.`;
      }

    } catch (error) {
      hostSpinner.fail(`Error from host: ${error.message}`);
    }
  }

  if (!consensusReached) {
    console.log(chalk.red.bold(`\n=== MAX TURNS (${MAX_TURNS}) REACHED WITHOUT CONSENSUS ===\n`));
  }

  console.log(chalk.dim(`Total turns: ${turnCount}`));

  // Ask user if they want to continue
  const { continueChoice } = await inquirer.prompt([
    {
      type: 'list',
      name: 'continueChoice',
      message: 'Puas dengan hasilnya?',
      choices: [
        { name: 'Ya, selesai', value: 'done' },
        { name: 'Belum, mau bahas lagi', value: 'continue' },
      ],
    },
  ]);

  if (continueChoice === 'continue') {
    const { followUp } = await inquirer.prompt([
      {
        type: 'input',
        name: 'followUp',
        message: 'Apa lagi yang mau dibahas?',
        validate: (input) => input.trim().length > 0 || 'Topik tidak boleh kosong',
      },
    ]);

    // Continue with same host and participants, pass existing log and title
    await runRoundtable(followUp, hostModel, participants, maxTokens, conversationHistory, conversationLog, title);
  } else {
    // Ask if user wants to save
    const { saveChoice } = await inquirer.prompt([
      {
        type: 'list',
        name: 'saveChoice',
        message: 'Simpan percakapan ke file?',
        choices: [
          { name: 'Ya', value: 'yes' },
          { name: 'Tidak', value: 'no' },
        ],
      },
    ]);

    if (saveChoice === 'yes') {
      const defaultFilename = `${title}.md`;
      const { filename } = await inquirer.prompt([
        {
          type: 'input',
          name: 'filename',
          message: 'Nama file:',
          default: defaultFilename,
        },
      ]);

      const finalFilename = filename.endsWith('.md') ? filename : `${filename}.md`;
      const markdown = generateMarkdown(topic, hostModel, participants, conversationLog, consensusReached);

      fs.writeFileSync(finalFilename, markdown);
      console.log(chalk.green(`\nPercakapan disimpan ke: ${finalFilename}`));
    }
  }
}

async function main() {
  console.log(chalk.bold.cyan('\n  MEJABUNDAR - AI Discussion CLI\n'));

  // Check API key
  if (!process.env.OPENROUTER_API_KEY) {
    console.error(chalk.red('Error: OPENROUTER_API_KEY environment variable not set'));
    console.log(chalk.dim('Set it with: export OPENROUTER_API_KEY="your-key-here"'));
    process.exit(1);
  }

  // Set default editor based on OS
  if (!process.env.EDITOR && !process.env.VISUAL) {
    process.env.EDITOR = process.platform === 'win32' ? 'notepad' : 'nano';
  }

  // Ask input method first
  const { inputMethod } = await inquirer.prompt([
    {
      type: 'list',
      name: 'inputMethod',
      message: 'How do you want to input the topic?',
      choices: [
        { name: 'Type here (single line)', value: 'inline' },
        { name: 'Open editor (multi-line)', value: 'editor' },
      ],
    },
  ]);

  let topic;
  if (inputMethod === 'editor') {
    const editorAnswer = await inquirer.prompt([
      {
        type: 'editor',
        name: 'topic',
        message: 'Enter the discussion topic:',
        validate: (input) => input.trim().length > 0 || 'Topic cannot be empty',
      },
    ]);
    topic = editorAnswer.topic;
  } else {
    const inlineAnswer = await inquirer.prompt([
      {
        type: 'input',
        name: 'topic',
        message: 'Enter the discussion topic:',
        validate: (input) => input.trim().length > 0 || 'Topic cannot be empty',
      },
    ]);
    topic = inlineAnswer.topic;
  }

  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'hostModel',
      message: 'Select host model:',
      choices: HOST_MODELS,
    },
    {
      type: 'checkbox',
      name: 'participants',
      message: 'Select participants (2-4):',
      choices: PARTICIPANT_MODELS.map(m => ({
        name: `${m.name} (${m.provider})`,
        value: m.value,
      })),
      validate: (input) => {
        if (input.length < 2) return 'Select at least 2 participants';
        if (input.length > 4) return 'Maximum 4 participants allowed';
        return true;
      },
    },
    {
      type: 'number',
      name: 'maxTokens',
      message: 'Max tokens per turn:',
      default: 4000,
      validate: (input) => {
        if (input < 100) return 'Minimum 100 tokens';
        if (input > 16000) return 'Maximum 16000 tokens';
        return true;
      },
    },
  ]);

  await runRoundtable(
    topic,
    answers.hostModel,
    answers.participants,
    answers.maxTokens
  );
}

main().catch(console.error);
