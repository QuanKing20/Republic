const { newGame } = require('./tests/harness.js');
const g = newGame('OH', 'D', 42);

// Test Analyst design
g.run('JDESIGN="analyst"');
let html = g.run('vJust()');
console.log('Analyst design - HTML length:', html.length);
console.log('Contains Analyst Workbench:', html.includes('Analyst'));

// Test Report design
g.run('JDESIGN="report"');
html = g.run('vJust()');
console.log('Report design - HTML length:', html.length);
console.log('Contains Official Report:', html.includes('Official'));

// Test Command design
g.run('JDESIGN="command"');
html = g.run('vJust()');
console.log('Command design - HTML length:', html.length);
console.log('Contains Command Center:', html.includes('Command'));