#!/usr/bin/env node
import { judge } from "./core";
const [source, suite, reference] = process.argv.slice(2);
if (!source || !suite) {
  console.error("forgecp solution.cpp cases.json [brute.cpp]");
  process.exitCode = 2;
} else
  judge(source, suite, reference)
    .then(({ passed, report }) => {
      console.log(report);
      process.exitCode = passed ? 0 : 1;
    })
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 2;
    });
