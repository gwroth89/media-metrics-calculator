// Two-proportion significance test and score interval. No page code here.
export const LEVELS=[[80,1.2815515655446],[85,1.4395314709385],[90,1.6448536269515],[95,1.9599639845401],[99,2.5758293035489]];
// Two-sided tail area of the normal distribution (complementary error function, relative error under 1.2e-7)
export const pval=z=>{const x=Math.abs(z)/Math.SQRT2,t=1/(1+x/2);return Math.min(1,t*Math.exp(-(x**2)-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277))))))))))};
// Score statistic for "B − A = d". Rates are the most likely pair that differ by exactly d; at d=0 this is the pooled z-test.
export const score=(xa,na,xb,nb,d)=>{
  let pa;
  if(d===0) pa=(xa+xb)/(na+nb);
  else{let lo=Math.max(0,-d),hi=Math.min(1,1-d);
    for(let i=0;i<80;i++){pa=(lo+hi)/2;const pb=pa+d,g=(xb?xb/pb:0)-(nb-xb?(nb-xb)/(1-pb):0)+(xa?xa/pa:0)-(na-xa?(na-xa)/(1-pa):0);if(g>0)lo=pa;else hi=pa}}
  const pb=pa+d;return (xb/nb-xa/na-d)/Math.sqrt(Math.max(1e-300,pa*(1-pa)/na+pb*(1-pb)/nb));
};
export const interval=(xa,na,xb,nb,c)=>{
  const h=xb/nb-xa/na,find=(lo,hi,t)=>{for(let i=0;i<80;i++){const d=(lo+hi)/2;if(score(xa,na,xb,nb,d)>t)lo=d;else hi=d}return (lo+hi)/2};
  return [find(-1,h,c),find(h,1,-c)];
};
