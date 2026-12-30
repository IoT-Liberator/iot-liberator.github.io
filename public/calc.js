const calc=document.getElementById('calc');
calc.hidden=false;
calc.oninput=()=>{
  const fields=[...calc.querySelectorAll('input')], out=calc.querySelector('output');
  if(fields.some(f=>!f.validity.valid || f.value==='')){
    out.value='Enter all amounts as nonnegative numbers and a percentage from 0 to 100.';
    return;
  }
  const [installs,sponsors,fees,taxes,costs,rate]=fields.map(f=>f.valueAsNumber);
  const gross=installs+sponsors, balance=gross-fees-taxes-costs;
  const pool=Math.max(0,balance)*rate/100;
  const format=n=>n.toLocaleString('en',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2});
  out.value='Revenue '+format(gross)+' · Balance '+format(balance)+' · Contributors '+format(pool)+' · Project '+format(balance-pool);
};

const author=document.getElementById('author-calc');
author.hidden=false;
author.oninput=()=>{
  const inputs=[...author.querySelectorAll('input')], out=author.querySelector('output');
  if(inputs.some(f=>!f.validity.valid || f.value==='')){
    out.value='Enter four nonnegative amounts, including any zeros.';
    return;
  }
  const [gross,store,tax,cost]=inputs.map(f=>Math.round(f.valueAsNumber*100));
  const net=gross-store-tax-cost;
  const amount=n=>(n/100).toLocaleString('en',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2});
  out.value='Net '+amount(net)+' · Author (100%) '+amount(Math.max(0,net))+' · Project share €0';
};
