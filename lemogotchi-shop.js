'use strict';
function getShopStock(s,{foods,shoes,hats,babyItems,gear,furniture,babyFoods}){
  let list=s.location===3&&s.stage>=1?foods:s.location===4&&s.stage>=2?[...shoes,...hats]:s.location===6&&s.stage>=1?[...babyItems,...(s.stage>=3?[...gear,...furniture]:[])]:null;
  return list&&list.filter(a=>{
    if(s.location===3&&((s.stage===1&&!babyFoods.includes(a))||(a[0]==='coffee'&&s.stage<3)))return false;
    if(a[0]==='smoko')return (s.adult?.followers||0)>=1000||!!s.bag.smoko;
    if(a[0]==='shank')return s.packages>=3;
    if(a[0]==='lemo')return (s.adult?.followers||0)>=300;
    if(a[0]==='diamond')return (s.adult?.explore||0)>=10&&s.bag.shank;
    if(a[0]==='capdiamond')return s.bag.shank&&s.bag.diamond&&(s.adult?.followers||0)>=2000;
    return a[2]!==0||s.bag[a[0]];
  });
}
// Commit only after confirmation; all eligibility checks precede mutation.
function commitShopPurchase(s,state,loc,a,stock){
  const [id,,price]=a;
  if(s!==state||s.location!==loc||(loc!==3&&s.bag[id])||s.coins<price||!stock?.includes(a))return false;
  s.coins-=price;
  s.bag[id]=(s.bag[id]||0)+1;
  return true;
}
function commitPetAdoption(s,state,a){
  const [id,,,price]=a;
  if(s!==state||s.location!==7||s.stage<3||Object.hasOwn(s.pets,id)||s.coins<price)return false;
  s.coins-=price;
  s.pets[id]=0;
  s.companion=id;
  return true;
}
