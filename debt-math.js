/* Fixed monthly-rate estimates. Ledger movements are not performed here. */
(function (root) {
  'use strict';
  const cents = (n, name) => {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(name + ' must be non-negative integer cents.');
    return n;
  };
  const iso = (date) => {
    if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date)) throw new RangeError('Use dates in YYYY-MM-DD format.');
    const parsed = new Date(date + 'T00:00:00Z');
    if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== date) throw new RangeError('Invalid calendar date.');
    return date;
  };
  function datePlusMonth(date, add) {
    const [year, month, day] = date.split('-').map(Number);
    const monthEnd = new Date(Date.UTC(year, month + add, 0));
    return monthEnd.toISOString().slice(0, 8) + String(Math.min(day, monthEnd.getUTCDate())).padStart(2, '0');
  }
  function today() {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
  }
  const checkedSum = (a,b) => cents(a+b, 'Calculation total');
  function compare({balanceCents, apr, requiredCents, extraCents = 0, extraMode = 'monthly', asOfDate = today(),
      firstPaymentDate, extraEvents = [], maxMonths = 1200}) {
    cents(balanceCents,'Balance'); cents(requiredCents,'Required payment'); cents(extraCents,'Extra payment');
    if (!Number.isFinite(apr) || apr < 0 || apr > 100) throw new RangeError('Rate must be between 0 and 100.');
    if (!['monthly','once'].includes(extraMode)) throw new RangeError('Unknown extra payment frequency.');
    if (!Number.isInteger(maxMonths) || maxMonths < 1 || maxMonths > 1200) throw new RangeError('Maximum months must be 1–1200.');
    const start = iso(asOfDate);
    const first = firstPaymentDate === undefined ? datePlusMonth(start,1) : iso(firstPaymentDate);
    if (first <= start) throw new RangeError('First payment must be after the balance date.');
    const events = extraEvents.map(({date,cents: amount}) => {
      if (iso(date) < start) throw new RangeError('An extra payment is before the balance date.');
      return {date,cents:cents(amount,'Scheduled extra payment')};
    }).filter(event => event.cents).sort((a,b) => a.date.localeCompare(b.date));
    function simulate(isPlan) {
      let balance = balanceCents, interestTotalCents = 0, totalPaidCents = 0, eventIndex = 0;
      const schedule = [{month:0,date:start,balanceCents:balance}];
      function finish(status) {
        const paid = status === 'paid_off';
        return {status, months:paid ? schedule.length-1 : null, payoffDate:paid ? schedule.at(-1).date : null,
          interestCents:paid ? interestTotalCents : null, totalPaidCents:paid ? totalPaidCents : null,
          projectedInterestCents:interestTotalCents, projectedPaidCents:totalPaidCents, balanceCents:balance, schedule};
      }
      if (!balance) return finish('paid_off');
      for (let month = 1; month <= maxMonths; month++) {
        // Use the original day as the anchor when an automatically selected due
        // date is shortened (e.g. Jan 31 -> Feb 28 -> Mar 31).
        const date = firstPaymentDate === undefined ? datePlusMonth(start,month) : datePlusMonth(first,month-1);
        const interestCents = Math.round(balance * apr / 1200);
        const basePaidCents = Math.min(requiredCents, checkedSum(balance, interestCents));
        let requestedExtraCents = isPlan && (extraMode === 'monthly' || month === 1) ? extraCents : 0;
        // An event enters the monthly bucket ending on the first due date
        // on or after its date; there is no intra-month interest proration.
        while (isPlan && eventIndex < events.length && events[eventIndex].date <= date) {
          requestedExtraCents = checkedSum(requestedExtraCents, events[eventIndex++].cents);
        }
        const extraPaidCents = Math.min(requestedExtraCents, balance + interestCents - basePaidCents);
        const paymentCents = basePaidCents + extraPaidCents;
        const principalCents = paymentCents - interestCents;
        balance -= principalCents;
        interestTotalCents = checkedSum(interestTotalCents, interestCents);
        totalPaidCents = checkedSum(totalPaidCents, paymentCents);
        schedule.push({month,date,paymentCents,basePaidCents,extraPaidCents,interestCents,principalCents,balanceCents:balance});
        if (!balance) return finish('paid_off');
        const ongoing = isPlan && extraMode === 'monthly' ? checkedSum(requiredCents,extraCents) : requiredCents;
        const noLaterExtra = !isPlan || eventIndex === events.length;
        const nextInterest = Math.round(balance * apr / 1200);
        if (noLaterExtra && ongoing <= nextInterest) {
          return finish(ongoing < nextInterest ? 'negative_amortization' : 'interest_only');
        }
      }
      return finish('cap');
    }
    const baseline = simulate(false), plan = simulate(true);
    const comparable = baseline.status === 'paid_off' && plan.status === 'paid_off';
    return {baseline,plan,monthsSaved:comparable ? baseline.months-plan.months : null,
      interestSavedCents:comparable ? baseline.interestCents-plan.interestCents : null};
  }
  function projectSavings({ principal = 0, apy = 0, monthly = 0, withdrawal = 0, months }) {
    const mr = Math.expm1(Math.log1p(apy / 100) / 12);
    let total = principal, withdrawals = 0;
    const balances = [total];
    for (let i = 0; i < months; i++) {
      const available = total + monthly;
      const actual = Math.min(withdrawal, available);
      withdrawals += actual;
      total = (available - actual) * (1 + mr);
      balances.push(total);
    }
    const deposits = principal + monthly * months;
    return {total, balances, deposits, withdrawals, interest: total - deposits + withdrawals};
  }
  const api = Object.freeze({compare, projectSavings});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MoneyDebt = api;
})(typeof globalThis === 'object' ? globalThis : this);
