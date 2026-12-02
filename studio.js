'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const editor = $('#editor');
  const fields = editor.elements;
  const lead = $('#lead');
  const mockup = $('#mockup');
  const tour = $('#tour');
  const inquiry = $('#inquiry');
  const steps = [...editor.querySelectorAll('.step')];
  const tabs = [...document.querySelectorAll('#steps button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const directions = {
    landscape: ['Fieldwork', 'Room to grow.', 'Thoughtful landscaping for the places you spend your days outside.', 'Garden design\nLandscape care\nSeasonal planting', 'Request a quote'],
    interiors: ['Form House', 'Make room for living.', 'Design and craftsmanship for the spaces you call home.', 'Renovations\nCustom finishes\nProject planning', 'Request a quote'],
    food: ['Juniper Table', 'A seat at our table.', 'Seasonal dishes and a warm welcome, from the first course to the last.', 'Seasonal menu\nPrivate dining\nCatering', 'Explore the menu'],
    fitness: ['Range Studio', 'Move with purpose.', 'Find a coaching rhythm that fits your life and your goals.', 'Personal training\nSmall groups\nCoaching', 'Book an appointment'],
    shop: ['Form & Found', 'Find your next favorite.', 'Explore a considered selection for everyday living.', 'New arrivals\nEveryday essentials\nGifts', 'Shop the collection'],
    studio: ['West Studio', 'Clarity for your next move.', 'A personal approach to solving the challenges that matter to your business.', 'Consulting\nStrategy\nImplementation', 'Get in touch'],
    other: ['Your business', 'Discover what we do.', 'Explore our services and find the right next step for you.', 'Our services\nOur approach\nWorking together', 'Get in touch']
  };
  const palettes = [
    ['Forest', '#254638', '#edcc83', '#faf7ee'], ['Cobalt', '#2438a3', '#a6dbff', '#f4f7ff'],
    ['Clay', '#773a28', '#f1a98c', '#fff3e1'], ['Ink', '#221e30', '#d6afff', '#fbf9fe']
  ];
  const colorKeys = ['primary_color','accent_color','background_color'];
  const designKeys = ['business_name','business_location','industry','layout','type','photo','headline','core_offer','services','story','section_order','website_goal',...colorKeys];
  let index = 0;
  let lastIndustry = 'landscape';
  let intent = 'Free demo';
  let sending = false;
  let lastSent = '';

  function seedIndustry(industry) {
    const previous = directions[lastIndustry];
    const next = directions[industry];
    ['headline','core_offer','services','website_goal'].forEach((key,i) => {
      if (!fields[key].value.trim() || fields[key].value === previous[i+1]) fields[key].value = next[i+1];
    });
    lastIndustry = industry;
  }
  function snapshot() {
    return Object.fromEntries(designKeys.map(key => [key,fields[key].value.trim()]));
  }
  function restore(data) {
    for (const key of designKeys) {
      const input = fields[key], value = data?.[key];
      if (typeof value !== 'string') continue;
      if (key === 'layout' && !['editorial','panorama','poster'].includes(value)) continue;
      if (input.options && ![...input.options].some(option => option.value === value)) continue;
      if (colorKeys.includes(key) && !/^#[\da-f]{6}$/i.test(value)) continue;
      input.value = value.slice(0,input.maxLength > 0 ? input.maxLength : 500);
    }
    lastIndustry = fields.industry.value;
  }
  function readable(hex) {
    const rgb = hex.match(/[a-f\d]{2}/gi).map(v => parseInt(v,16)/255)
      .map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2] > .179 ? '#080808' : '#ffffff';
  }
  function animate(element) {
    if (!reduced.matches && element.animate) {
      element.getAnimations().forEach(a => a.cancel());
      element.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
    }
  }
  function paint() {
    const d = snapshot(), sample = directions[d.industry];
    mockup.dataset.layout = d.layout;
    const vars = {'--brand':d.primary_color,'--accent':d.accent_color,'--paper':d.background_color,
      '--ink':readable(d.background_color),'--on-brand':readable(d.primary_color),'--on-accent':readable(d.accent_color),
      '--face':d.type==='serif'?'Georgia,serif':'Manrope,Arial,sans-serif','--weight':d.type==='heavy'?'800':'500','--case':d.type==='heavy'?'uppercase':'none'};
    Object.entries(vars).forEach(([key,value]) => mockup.style.setProperty(key,value));
    mockup.querySelectorAll('[data-brand]').forEach(el => el.textContent=d.business_name || sample[0]);
    $('[data-title]').textContent=d.headline || d.business_name || sample[1];
    $('[data-offer]').textContent=d.core_offer;
    $('[data-location]').textContent=d.business_location;
    $('[data-area]').textContent=d.business_location ? 'Serving '+d.business_location : '';
    mockup.querySelectorAll('[data-action]').forEach(el => el.textContent=d.website_goal);
    const photo=d.photo==='auto' ? (d.industry==='other'?'studio':d.industry) : d.photo;
    const src='studio-media/'+photo+'.jpg';
    if ($('#hero-photo').getAttribute('src')!==src) $('#hero-photo').src=src;
    const services=d.services.split(/\n/).map(s=>s.trim()).filter(Boolean).slice(0,6);
    $('#offerings').hidden=!services.length;
    const story=$('#story-panel');
    story.hidden=!d.story;
    $('#story-copy').textContent=d.story;
    if (d.section_order==='story') $('#offerings').before(story);
    else $('#offerings').after(story);
    mockup.querySelector('[data-scroll="offerings"]').hidden=!services.length;
    $('[data-services-title]').textContent=({shop:'The collection',food:'At the table',fitness:'Ways to train'})[d.industry] || 'What we do';
    $('#service-list').replaceChildren(...services.map(s=>{const el=document.createElement('span');el.textContent=s;return el}));
    $('#preview-label').textContent=d.business_name ? d.business_name+' · live mockup' : 'Sample homepage';
  }
  function move(step, focus=true) {
    index=step;
    steps.forEach((panel,i)=>{panel.hidden=i!==step;tabs[i].setAttribute('aria-current',i===step?'step':'false')});
    $('[data-progress-fill]').style.width=((step+1)*25)+'%';
    $('#back').hidden=step===0;
    $('#next').hidden=step===3;
    $('#next').textContent=['Choose my design →','Shape the content →','Review my mockup →'][step] || '';
    if (focus) steps[index].querySelector('h1,h2').focus();
  }
  palettes.forEach(([name,...colors])=>{
    const b=document.createElement('button');b.type='button';b.className='palette';b.title=name;b.setAttribute('aria-label','Use '+name+' palette');
    colors.forEach(color=>{const chip=document.createElement('i');chip.style.background=color;b.append(chip)});
    b.onclick=()=>{colorKeys.forEach((key,i)=>fields[key].value=colors[i]);paint();animate(mockup)};
    $('#palettes').append(b);
  });
  seedIndustry('landscape');
  const saved=new URLSearchParams(location.hash.slice(1));
  if (saved.get('concept')==='1') restore(Object.fromEntries(saved));
  paint();move(saved.get('concept')==='1'?3:0,false);
  editor.addEventListener('input',e=>{if(e.target.name==='industry')seedIndustry(fields.industry.value);paint()});
  editor.addEventListener('change',e=>{if(['layout','type','photo','industry'].includes(e.target.name)){mockup.scrollTop=0;animate(mockup.querySelector('.sample-hero'))}});
  editor.addEventListener('submit',e=>{e.preventDefault();if(index<3)move(index+1)});
  tabs.forEach((tab,i)=>tab.onclick=()=>move(i));
  $('#next').onclick=()=>move(Math.min(3,index+1));$('#back').onclick=()=>move(Math.max(0,index-1));
  document.querySelectorAll('[data-explore]').forEach(b=>b.onclick=()=>{$('#tour-dock').append(mockup);tour.showModal();mockup.scrollTop=0});
  tour.addEventListener('close',()=>{$('#dock').append(mockup);mockup.scrollTop=0});
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  mockup.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>{
    const section=document.getElementById(b.dataset.scroll);
    mockup.scrollBy({top:section.getBoundingClientRect().top-mockup.getBoundingClientRect().top,behavior:reduced.matches?'instant':'smooth'});
  });
  document.querySelectorAll('[data-intent]').forEach(b=>b.onclick=()=>{
    if (tour.open) tour.close();
    intent=b.dataset.intent;
    const meeting=intent==='Design meeting';
    $('#intent-title').textContent=meeting?'Request a design meeting':'Request your free demo';
    $('#intent-copy').textContent=meeting?'Send Ethan this mockup and a time that suits you. He’ll email you to confirm a slot.':'Send Ethan your mockup and brief. He’ll follow up by email about your custom demo.';
    $('#time-field').hidden=!meeting;lead.elements.availability.disabled=!meeting;lead.elements.availability.required=meeting;
    lead.elements.business_name.value=fields.business_name.value;
    const received=lastSent===JSON.stringify([intent,snapshot(),fields.design_notes.value,fields.ideal_customer.value]);
    lead.hidden=received;$('#receipt').hidden=!received;
    $('#delivery-error').textContent='';inquiry.showModal();
  });
  inquiry.addEventListener('cancel',e=>{if(sending)e.preventDefault()});
  lead.addEventListener('submit',async e=>{
    e.preventDefault();if(sending || !lead.reportValidity())return;
    fields.business_name.value=lead.elements.business_name.value.trim();paint();
    const d=snapshot(), params=new URLSearchParams({concept:'1',...d});
    lead.elements.mockup_url.value='https://denalimarketing.org/free-demo#'+params;
    lead.elements.subject.value='Denali '+intent.toLowerCase()+' request — '+d.business_name;
    lead.elements.demo_brief.value=Object.entries({...d,ideal_customer:fields.ideal_customer.value,design_notes:fields.design_notes.value}).filter(([,v])=>v).map(([k,v])=>k.replaceAll('_',' ')+': '+v).join('\n');
    const send=lead.querySelector('[type=submit]');sending=true;send.disabled=true;send.textContent='Sending…';$('.dismiss').disabled=true;$('#delivery-error').textContent='';
    try {
      const response=await fetch(lead.action,{method:'POST',body:new FormData(lead),headers:{Accept:'application/json'},signal:AbortSignal.timeout(25000)});
      if(!response.ok || (await response.json()).success!==true)throw Error('delivery');
      lastSent=JSON.stringify([intent,d,fields.design_notes.value,fields.ideal_customer.value]);lead.hidden=true;$('#receipt').hidden=false;
      $('#receipt-copy').textContent=intent==='Design meeting'?'Ethan received your mockup and preferred time. Look for his scheduling email.':'Ethan received your design direction and will follow up by email.';
      $('#receipt button').focus();
    }catch{
      const fallback=document.createElement('a');fallback.textContent='Email Ethan your mockup';fallback.href='mailto:ethankimball8@gmail.com?subject='+encodeURIComponent(lead.elements.subject.value)+'&body='+encodeURIComponent(lead.elements.mockup_url.value+'\n'+(lead.elements.availability.disabled?'':lead.elements.availability.value));
      $('#delivery-error').replaceChildren('We couldn’t confirm delivery. Try again or ',fallback,'.');
    }finally{sending=false;send.disabled=false;send.textContent='Send inquiry';$('.dismiss').disabled=false}
  });
})();
