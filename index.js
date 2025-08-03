const util = require('node:util')
const fs = require('node:fs/promises');
const options = {
  text: {
    type: 'string',
    short: 't'
  },
  file: {
    type: 'string',
    short: 'f'
  },
  wordCount: {
    type: 'string',
    short: 'c'
  }
}

const { values } = util.parseArgs({ options });
const xor = (a, b) => Boolean((a || b) && !(a && b));

const validateInputData = async () => {
  const { text, file, wordCount } = values;
  let numRegex = /[0-9]/gi;
  let count = 100;

  if (wordCount && wordCount.replace(numRegex, "").length > 0) {
    console.log("Word count contains invalid chars.\nUsing default count of 100.");
  }
  else if (wordCount) {
    count = parseInt(wordCount);
  }

  if (!xor(text, file)) {
    throw new Error(text && file ?
      "Specify text or a file path, not both." :
      "Either text or a file path must be specified."
    );
  }

  return {
    text: text ?? await fs.readFile(file, { encoding: 'utf8'} ),
    count
  }
}

class MarkovMachine {
  constructor(text) {
    let words = text.split(/[ \r\n]+/);
    this.words = words.filter(c => c !== "");
    this.bigrams = this.makeChains();
  }

  makeChains() {
    let chains = {};
    let idx = 1;
    const wordsLength = this.words.length;
    const alphanumericRegex = /[^a-z0-9]/gi;
    for (let i = 0; i < wordsLength - 1; i++) {

      let word = this.words[i];
      let nextWord = this.words[i + 1];
      let valueWord = !this.words[i + 2] ? 
        null :
        this.words[i + 2].replace(alphanumericRegex, "").toLowerCase();
      let cleanedWord = word.replace(alphanumericRegex, "").toLowerCase();
      let cleanedNextWord = nextWord.replace(alphanumericRegex, "").toLowerCase();
      let key = `${cleanedWord} ${cleanedNextWord}`;
      let terminateSentence = nextWord.includes(".");

      if (terminateSentence) {
        if (!chains[key]) {
          chains[key] = new Set([null]);
        }
        else {
          chains[key].add(null);
        }
        i += 1;
      }
      else {
        if (!chains[key]) {
          chains[key] = new Set([valueWord]);
        }
        else {
          chains[key].add(valueWord);
        }
      }
    }
    return chains;
  }

  makeText(numWords) {
    const bigramKeys = Object.keys(this.bigrams);
    const alphanumericRegex = /[^a-z0-9]/gi;
    const getWordPair = () => {
      const randKeyIdx = Math.floor(Math.random() * bigramKeys.length);
      const wordPair = (bigramKeys[randKeyIdx].charAt(0).toUpperCase() + bigramKeys[randKeyIdx].slice(1)).split(" ");
      return wordPair;
    }
    const generatedText = [...getWordPair()];
    for (let i = 1; i < numWords - 1; i++) {
      let curWordCleaned = generatedText[i].replace(alphanumericRegex, "").toLowerCase();
      let prevWordCleaned = generatedText[i - 1].replace(alphanumericRegex, "").toLowerCase();
      let findBigram = `${prevWordCleaned} ${curWordCleaned}`;
      let randBigramVal;
      if (this.bigrams[findBigram]) {
        let bigramValsArr = Array.from(this.bigrams[findBigram])
        if (bigramValsArr.length === 1 && bigramValsArr[0] === null) {
          generatedText[i] += "."
          let wordPair = getWordPair();
          generatedText.push(...wordPair);
          i += 1;
        }
        else {
          while (!randBigramVal) {
            let randIdx = Math.floor(Math.random() * bigramValsArr.length);
            randBigramVal = bigramValsArr[randIdx];
          }
          generatedText.push(randBigramVal);
        }
      }
      else {
        generatedText[i] += "."
        let wordPair = getWordPair();
        generatedText.push(...wordPair);
        i += 1;
      }
    }
    generatedText[generatedText.length - 1] += ".";
    return generatedText.join(" ");
  }
}

const run = async () => {
  const { text, count } = await validateInputData();
  const markov_instance = new MarkovMachine(text);
  console.log(markov_instance.makeText(count));
}

run();