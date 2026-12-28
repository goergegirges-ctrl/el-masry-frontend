import {useEffect,useState} from 'react'
import './occasion.css'
const motifs={newyear:'✦',ramadan:'☾',eid:'✧',blackfriday:'%',christmas:'✶'}
function Pine(){
  return <svg className="pine" viewBox="0 0 260 125" fill="none">
    <defs><g id="spruce">{Array.from({length:16},(_,i)=><path key={i} d={'M'+(i*6)+' 0l-23 -15m23 15l-21 18'} stroke={['#277760','#55a882','#197058'][i%3]} strokeWidth="3" strokeLinecap="round"/>)}</g></defs>
    <use href="#spruce" transform="translate(0 12) rotate(22)"/><use href="#spruce" transform="translate(17 0) rotate(61)"/><use href="#spruce" transform="translate(70 0) rotate(14)"/>
    {[72,112,154].map((x,i)=><g key={x}><path d={'M'+x+' 0v'+(62-i*12)} stroke="#fcd584"/><circle cx={x} cy={66-i*12} r={i===1?16:11} fill={i===1?'#bb343f':'#efb95d'}/><circle cx={x-3} cy={62-i*12} r="3" fill="#ffffff99"/></g>)}
  </svg>
}
export function Decor({choice,intensity}){
  const [hidden,set]=useState(document.hidden)
  useEffect(()=>{const on=()=>set(document.hidden);document.addEventListener('visibilitychange',on);return()=>document.removeEventListener('visibilitychange',on)},[])
  if(!motifs[choice])return null
  const xmas=choice==='christmas'
  return <div className={'garland '+(hidden?'paused':'')} aria-hidden="true">
    {xmas?<><Pine/><div className="wire">{Array.from({length:28},(_,i)=><i key={i} style={{top:Math.sin(i*Math.PI/9)*7+7,animationDelay:-i*.31+'s',animationName:intensity?'twinkle':'none'}}/>)}</div></>:<span className="motif">{motifs[choice]}</span>}
    {choice==='ramadan'&&<><div className="lantern"/><div className="lantern pair"/></>}
    {choice!=='blackfriday'&&Array.from({length:Math.round(intensity*.42)},(_,i)=><b key={i} style={{left:(i*37%99)+'%',animationDelay:-(i*1.3)+'s',animationDuration:7+i%5+'s',top:(i*31%96)+'%',width:2+i%4,height:2+i%4}}/>)}
  </div>
}
