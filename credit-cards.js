(function(root){
  'use strict';
  const MAX = 600;
  const round = n => Math.round(n);
  const cents = n => Number.isFinite(Number(n)) ? Math.max(0, round(Math.min(Number(n), 999999999) * 100)) : 0;
  const iso = date => date.toISOString().slice(0, 10);
  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+date) && iso(date) === value && value >= '1900-01-01' && value <= '2200-12-31';
  }
  function monthFrom(date, offset) {
    const d = new Date(date + 'T00:00:00Z');
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + offset + 1, 0);
    d.setUTCDate(Math.min(day, d.getUTCDate()));
    return iso(d);
  }
  const balance = card => (cents(card.regularBalance) + cents(card.promo?.balance)) / 100;
  function estimate(card, today) {
    let regular = cents(card.regularBalance);
    let promo = cents(card.promo?.balance);
    const monthly = cents(card.plannedPayment ?? card.minimumPayment);
    const apr = Number(card.apr) || 0;
    const due = card.dueDate;
    const expires = card.promo?.expires;
    const share = card.promo?.plannedShare == null ? null : cents(card.promo.plannedShare);
    const snapshotValid = validDate(card.asOf) && card.asOf <= today;
    const dueValid = snapshotValid && validDate(due) && due >= today && due > card.asOf;
    const activePromo = promo > 0;
    const expiryValid = validDate(expires);
    const result = {monthly, activePromo, dueValid, slots: null, target: null, payoff: null, promoPayoff: null, promoLeft: null, reason: null};
    if (activePromo && expiryValid && expires <= today) result.reason = 'expired';
    else if (!dueValid) result.reason = 'update_dates';
    else if (activePromo && !expiryValid) result.reason = 'update_dates';
    if (result.reason) return result;
    if (activePromo) {
      let slots = 0;
      while (slots < MAX && monthFrom(due, slots) < expires) slots++;
      if (slots === MAX) return {...result, reason:'range'};
      result.slots = slots;
      result.target = slots ? Math.ceil(promo / slots) : null;
      if (!slots) return {...result, reason:'no_slots', promoLeft:promo};
    }
    if (monthly < cents(card.minimumPayment)) return {...result, reason:'under_minimum'};
    if (activePromo && share === null) return {...result, reason:'no_share'};
    if (activePromo && share > monthly) return {...result, reason:'invalid_share'};
    if (!regular && !promo) return {...result, reason:'no_balance'};
    if (!monthly) return {...result, reason:'no_payment'};
    for (let n = 0; n < MAX; n++) {
      const day = monthFrom(due, n);
      if (promo && day >= expires) return {...result, reason:'promo_shortfall', promoLeft:promo};
      const interest = round(regular * apr / 1200);
      if (!promo && regular && interest >= monthly) return {...result, reason:'interest_only'};
      regular += interest;
      const reserve = Math.min(promo, share ?? 0);
      const payRegular = Math.min(regular, monthly - reserve);
      regular -= payRegular;
      // Once the regular bucket is covered, any remainder goes to the promo.
      if (promo) {
        promo = Math.max(0, promo - (monthly - payRegular));
        if (!promo) result.promoPayoff = day;
      }
      if (!regular && !promo) return {...result, payoff:day};
    }
    return {...result, reason:'range'};
  }

  // Android keyboards and pasted statements can include currency symbols,
  // grouping commas and percent signs, which number inputs silently reject.
  function parseAmount(raw, percent = false) {
    if (typeof raw !== 'string') return NaN;
    const stripped = percent ? raw.trim().replace(/%$/, '').trim() : raw.trim().replace(/^\$\s*/, '');
    const digits = percent ? '(?:\\d+(?:\\.\\d{1,3})?|\\.\\d{1,3})'
      : '(?:(?:\\d+|\\d{1,3}(?:,\\d{3})+)(?:\\.\\d{1,2})?|\\.\\d{1,2})';
    if (!new RegExp('^' + digits + '$').test(stripped)) return NaN;
    const n = Number(stripped.replace(/,/g, ''));
    return n <= (percent ? 100 : 999999999) ? n : NaN;
  }
  const api = {balance, cents, estimate, monthFrom, validDate, parseAmount};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MoneyCards = api;
})(typeof globalThis === 'object' ? globalThis : this);
