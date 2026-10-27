/* Dump the exam data as JSON so the Python maths checker can read it.
   Run:  node _dump_ujian.js > _ujian_data.json                        */
const fs = require("fs");
const path = require("path");
const here = __dirname;

const code =
  fs.readFileSync(path.join(here, "ujian-svg.js"), "utf8") + "\n" +
  fs.readFileSync(path.join(here, "ujian-data.js"), "utf8") + "\n" +
  "console.log(JSON.stringify(UJIAN_SETS.map(s => ({\n" +
  "  id: s.id,\n" +
  "  questions: s.questions.map(q => ({ topic: q.topic, q: q.q, opts: q.opts, ans: q.ans, exp: q.exp, hasSvg: !!q.svg }))\n" +
  "}))));";

eval(code);
