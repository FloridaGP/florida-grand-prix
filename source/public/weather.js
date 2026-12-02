(() => {
  const $ = id => document.getElementById(id);
  const status = $('weather-status'), button = $('weather-refresh');
  const params = new URLSearchParams({latitude:'28.62',longitude:'-81.17',current:'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m',hourly:'temperature_2m,precipitation_probability,weather_code',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max',temperature_unit:'fahrenheit',wind_speed_unit:'mph',timezone:'America/New_York',timeformat:'unixtime',forecast_days:'16'});
  const endpoint = 'https://api.open-meteo.com/v1/forecast?' + params;
  const num = (v, suffix='') => typeof v === 'number' && Number.isFinite(v) ? Math.round(v)+suffix : '—';
  const hour = t => new Date(t*1000).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric'});
  const condition = c => ({0:'Clear sky',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Freezing fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',56:'Freezing drizzle',57:'Freezing drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Light showers',81:'Showers',82:'Heavy showers',85:'Snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'}[c] || 'Conditions unavailable');
  let lastSuccess = null;
  async function update() {
    if (button.disabled) return;
    button.disabled = true;
    status.classList.remove('weather-error');
    status.textContent = 'Updating local weather…';
    try {
      const res = await fetch(endpoint,{signal:AbortSignal.timeout(15000),cache:'no-store'});
      if (!res.ok) throw new Error('Weather request failed');
      const data = await res.json();
      if (!data.current || !Number.isFinite(data.current.temperature_2m) || !Array.isArray(data.hourly?.time)) throw new Error('Incomplete weather response');
      const c = data.current, h = data.hourly;
      $('wx-temp').textContent = num(c.temperature_2m,'°F');
      $('wx-feels').textContent = num(c.apparent_temperature,'°F');
      $('wx-condition').textContent = condition(c.weather_code);
      $('wx-humidity').textContent = 'Humidity '+num(c.relative_humidity_2m,'%');
      $('wx-wind').textContent = num(c.wind_speed_10m,' mph');
      $('wx-gust').textContent = 'Gusts '+num(c.wind_gusts_10m,' mph');
      const now = Date.now()/1000, start = h.time.findIndex(t=>t>=now);
      $('wx-rain').textContent = start>=0 ? num(h.precipitation_probability?.[start],'%') : '—';
      $('wx-hours').replaceChildren();
      if(start>=0) h.time.slice(start,start+6).forEach((t,offset)=>{
        const i=start+offset, cell=document.createElement('div');cell.className='weather-hour';
        const time=document.createElement('span'), temp=document.createElement('strong'), rain=document.createElement('span');
        time.textContent=hour(t);temp.textContent=num(h.temperature_2m?.[i],'°F');rain.textContent='Rain '+num(h.precipitation_probability?.[i],'%');
        cell.append(time,temp,rain);$('wx-hours').append(cell);
      });
      const day = data.daily?.time?.findIndex(t=>new Date(t*1000).toLocaleDateString('en-CA',{timeZone:'America/New_York'})==='2027-02-27');
      if(day>=0) $('wx-meet').textContent='February 27 meet-day forecast: high '+num(data.daily.temperature_2m_max?.[day],'°F')+', low '+num(data.daily.temperature_2m_min?.[day],'°F')+' · Rain chance '+num(data.daily.precipitation_probability_max?.[day],'%')+'. Forecast may change.';
      $('weather-data').hidden=false;
      lastSuccess=new Date();
      status.textContent='Updated '+lastSuccess.toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET · Model conditions as of '+hour(c.time)+' ET';
    } catch(error) {
      status.classList.add('weather-error');
      status.textContent=lastSuccess ? 'Refresh unavailable. Displaying older data last retrieved '+lastSuccess.toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' ET. Retry or use the National Weather Service link.' : 'Live weather is temporarily unavailable. Tap Refresh to retry or use the National Weather Service link below.';
    } finally { button.disabled=false; }
  }
  button.addEventListener('click',update);
  update();
  setInterval(()=>{if(!document.hidden) update();},15*60*1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!lastSuccess||Date.now()-lastSuccess.getTime()>15*60*1000)) update();});
})();
