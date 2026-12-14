'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {compare, projectSavings} = require('../debt-math.js');

const fixed = {balanceCents:10000, apr:0, requiredCents:3000, asOfDate:'2026-01-31'};
const onetime = compare({...fixed,extraCents:2000,extraMode:'once'});
assert.equal(onetime.baseline.payoffDate,'2026-05-31');
assert.equal(onetime.plan.payoffDate,'2026-04-30');
assert.equal(onetime.plan.schedule[1].date,'2026-02-28');
assert.equal(onetime.plan.schedule[2].date,'2026-03-31');
assert.equal(onetime.plan.schedule[3].paymentCents,2000);
assert.equal(onetime.monthsSaved,1);
assert.equal(onetime.interestSavedCents,0);
assert.equal(compare({...fixed,firstPaymentDate:'2026-02-15'}).plan.payoffDate,'2026-05-15');
const dated = compare({...fixed,extraEvents:[{date:'2026-03-01',cents:3000}]});
assert.equal(dated.plan.schedule[1].extraPaidCents,0);
assert.equal(dated.plan.schedule[2].extraPaidCents,3000);
assert.equal(compare({...fixed,apr:12,requiredCents:100}).plan.status,'interest_only');
assert.equal(compare({...fixed,apr:12,requiredCents:99}).plan.status,'negative_amortization');
assert.equal(compare({...fixed,maxMonths:2}).plan.status,'cap');
assert.equal(compare({...fixed,maxMonths:2}).monthsSaved,null);
assert.equal(compare({...fixed,balanceCents:0}).plan.months,0);
assert.throws(() => compare({...fixed, asOfDate:'2026-02-30'}), RangeError);
assert.throws(() => compare({...fixed, extraCents:-1}),RangeError);
const mortgage = compare({balanceCents:20000000,apr:5,requiredCents:107364,extraCents:15000,asOfDate:'2026-01-31'});
assert(mortgage.interestSavedCents > 0 && mortgage.monthsSaved > 0);
assert.equal(mortgage.plan.totalPaidCents,mortgage.plan.interestCents+20000000);
const apy = projectSavings({principal:1000,apy:12,months:12});
assert(Math.abs(apy.total-1120) < 0.000001);
const drained = projectSavings({principal:10,apy:12,withdrawal:100,months:12});
assert.equal(drained.total,0);
assert.equal(drained.interest,0);
assert.equal(drained.withdrawals,10);

let src = fs.readFileSync(require.resolve('../app.js'),'utf8');
let loan = src.slice(src.indexOf('  recalculateLoanBalances('),src.indexOf('  calculatePaycheck()'));
let calc = src.slice(src.indexOf('  recalculateBalances()'),src.indexOf('  /*',src.indexOf('  recalculateBalances()')));
const proto = vm.runInNewContext('({' + loan + ',' + calc + '})');
const fake = Object.assign(proto, {
  state:{loans:[{initialBalance:10000,balanceAsOf:'2026-01-01',rate:0,escrow:100,paymentFilter:'MY LENDER'}],
    accounts:{},transactions:[{date:'2026-02-01',description:'MY LENDER',amount:-500}]},
  getOrderedLedger:()=>[],recalculateVaultBalances:()=>{}
});
fake.recalculateBalances();
assert.equal(fake.state.loans[0].balance,9600);
fake.state.transactions[0].deletedAt='2026-02-02';
fake.recalculateBalances();
assert.equal(fake.state.loans[0].balance,10000);
console.log('Debt planner, APY, and ledger escrow assertions passed.');
