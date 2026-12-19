import { createFileRoute } from '@tanstack/react-router';
import Game from '@/game/Game';
export const Route = createFileRoute('/')({
 ssr:false,
 head:()=>({meta:[{title:'PROJECT STRIKE — Enter the Range'},{name:'description',content:'An original playable 3D tactical training range. Refine your aim with desktop and Android touch controls.'},{property:'og:title',content:'PROJECT STRIKE — Enter the Range'},{property:'og:description',content:'Precision is everything. Play an original local first-person tactical training range.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:Game,
});