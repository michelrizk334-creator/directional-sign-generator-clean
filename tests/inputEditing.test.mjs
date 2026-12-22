import test from "node:test";
import assert from "node:assert/strict";

test("typing and editing preserve the original input elements while refreshing the preview", async()=>{
  const control=(field,index=0)=>({
    dataset:{field,index:String(index)},value:"",
    addEventListener(type,handler){this[type]=handler;}
  });
  const english=control("english"),arabic=control("arabic"),route=control("routeNumber"),arrow=control("arrowCode"),side=control("textSide"),show=control("showArrow"),factor=control("arrowIncreaseFactor");
  const arrowIcon={innerHTML:""};
  arrow.closest=()=>({querySelector:()=>arrowIcon});
  let renderCount=0;
  const controls={};
  const inputPanel={
    set innerHTML(value){this.markup=value;renderCount++;},
    get innerHTML(){return this.markup;},
    querySelector(sel){return controls[sel]??=control("");},
    querySelectorAll(sel){return sel==="[data-field]"?[english,arabic,route,arrow,side,show,factor]:[];}
  };
  const roots={"input-panel":inputPanel};
  const prev=globalThis.document;
  globalThis.document={
    getElementById(id){if(["project-panel","standalone-project"].includes(id))return null;return roots[id]??=control("");},
    createElement(tag){return tag==="canvas"?{getContext(){return null;}}:{};}
  };
  try{
    await import("../js/app.js");
    assert.equal(renderCount,1);
    // Multiple successive events on the same text input; no replacement.
    for(const value of ["S","ST","STA","STAD","STADIUM","STADIU","STADIUM"]){
      english.value=value;
      english.input({target:english});
      assert.equal(renderCount,1);
      assert.ok(roots["sign-preview-2d"].innerHTML.includes(">"+value+"</text>"));
    }
    for(const value of ["م","مد","مدينة"]){
      arabic.value=value;arabic.input({target:arabic});
      assert.equal(renderCount,1);
      assert.ok(roots["sign-preview-2d"].innerHTML.includes(">"+value+"</text>"));
    }
    route.value="123";route.input({target:route});assert.equal(renderCount,1);
    assert.ok(roots["sign-preview-2d"].innerHTML.includes(">123</text>"));
    arrow.value="506";arrow.change({target:arrow});
    assert.equal(renderCount,1);
    assert.match(arrowIcon.innerHTML,/Arrow 506/);
    const priorPreview=roots["sign-preview-2d"].innerHTML;
    side.value="left";side.change({target:side});
    assert.equal(renderCount,1);
    assert.notEqual(roots["sign-preview-2d"].innerHTML,priorPreview);
    const arrowRow={style:{}};
    show.closest=()=>({querySelector(sel){return sel===".arrow-select-row"?arrowRow:sel==='[data-field="arrowIncreaseFactor"]'?factor:arrow;}});
    show.value="no";show.change({target:show});
    assert.equal(renderCount,1);
    assert.equal(arrow.disabled,true);
    assert.equal(factor.disabled,true);
    assert.equal(arrowRow.style.display,"none");
    show.value="yes";show.change({target:show});
    assert.equal(arrow.disabled,false);
    assert.equal(factor.disabled,false);
    assert.equal(arrowRow.style.display,"");
    const beforeFactor=roots["sign-preview-2d"].innerHTML;
    factor.value="2";factor.change({target:factor});
    assert.notEqual(roots["sign-preview-2d"].innerHTML,beforeFactor);
    assert.equal(renderCount,1);
    assert.equal(renderCount,1);
    const color=controls["#sign-color"];
    color.change({target:{value:"blue"}});
    assert.equal(renderCount,1);
    assert.match(roots["sign-preview-2d"].innerHTML,/fill="#0029a6"/);
    controls["#add-destination"].click();
    assert.equal(renderCount,2);
  }finally{
    if(prev===undefined)delete globalThis.document;else globalThis.document=prev;
  }
});
