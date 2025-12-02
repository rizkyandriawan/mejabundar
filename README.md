# Mejabundar

CLI untuk mengadakan diskusi roundtable antar AI models. Lempar topik, pilih host dan peserta, biarkan mereka debat sampai konsensus tercapai.

## Kenapa?

- Brainstorming dengan multiple perspectives
- AI di-prompt untuk **brutally honest** - gak cuma "I agree" doang
- Host model akan summarize dan push diskusi sampai konsensus
- Hasil bisa disimpan ke markdown

## Install

```bash
git clone git@github.com:rizkyandriawan/mejabundar.git
cd mejabundar
npm install
```

## Setup

```bash
export OPENROUTER_API_KEY="sk-or-v1-xxx"
```

Dapatkan API key di [openrouter.ai](https://openrouter.ai)

## Usage

```bash
npm start
# atau
node index.js
```

### Flow

1. Ketik topik diskusi (multi-line, buka editor)
2. Pilih host model (Claude Opus 4.5, GPT-5.1, atau Gemini 3 Pro)
3. Pilih 2-4 participant models (checkbox)
4. Set max tokens per turn (default: 4000)
5. Diskusi berjalan sampai konsensus atau max 30 turns
6. Pilih mau lanjut bahas atau selesai
7. Simpan ke file markdown (optional)

## Models

**Host:**
- Claude Opus 4.5 (Anthropic)
- GPT-5.1 (OpenAI)
- Gemini 3 Pro Preview (Google)

**Participants:**
| Provider | Models |
|----------|--------|
| Anthropic | Opus 4.5, Sonnet 4.5, Haiku 4.5, Sonnet 4, Haiku 3.5 |
| OpenAI | GPT-5.1, GPT-5 Mini, GPT-5 Nano, GPT-4o |
| Google | Gemini 3 Pro, Gemini 2.5 Pro, Gemini 2.5 Flash |
| xAI | Grok 4, Grok 4 Fast, Grok 3 |
| DeepSeek | V3.1, V3 |
| Qwen | Qwen 3 Next 80B |

## Contoh Topik Seru

```
Siapa yang lebih kuat: Goku Ultra Instinct vs Saitama?
```

```
Apakah Thanos sebenarnya benar? Sacrificing half for greater good?
```

```
Tabs vs Spaces: mana yang lebih superior dan kenapa orang yang pilih sebaliknya adalah barbar?
```

```
Apakah nasi goreng lebih baik dimakan pakai sendok atau garpu? Atau tangan?
```

```
Indomie goreng vs Indomie kuah: mana yang lebih layak jadi warisan budaya UNESCO?
```

## Output

Hasil diskusi bisa disimpan ke markdown dengan format:

```markdown
# Topik Diskusi

**Date:** 2025-12-02
**Host:** GPT-5.1
**Participants:** Claude Opus 4.5, Gemini 2.5 Pro
**Consensus:** Yes/No

---

### [1] Claude Opus 4.5
Response...

### [2] Gemini 2.5 Pro
Response...

### [3] HOST (GPT-5.1)
Summary...
```

## Tips

- Pakai model murah dulu buat test (GPT-5 Mini/Nano, Gemini Flash, DeepSeek)
- Topik kontroversial = debat lebih seru
- Max tokens 1000-2000 cukup untuk diskusi cepat

## License

ISC
