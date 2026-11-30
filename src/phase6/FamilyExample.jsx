import React from 'react';

// An explanatory illustration, never a real family record or a claimed relationship.
export function FamilyExample(){
 return <aside className="family-example" aria-label="Illustration of a family connection">
  <p className="step">A FAMILY CONNECTION, AT A GLANCE</p>
 <h2>One tree. A connection you can see.</h2>
  <svg viewBox="0 0 340 220" role="img" aria-label="Example: you and a cousin share a grandparent">
   <path d="M170 64V88H80V111M170 88H260V111M80 151V176M260 151V176" fill="none" stroke="#768c70" strokeWidth="2"/>
   <g fill="#fffefa" stroke="#a9b79b"><rect x="105" y="16" width="130" height="48" rx="12"/><rect x="20" y="111" width="120" height="40" rx="10"/><rect x="200" y="111" width="120" height="40" rx="10"/><rect x="200" y="176" width="120" height="40" rx="10"/></g>
   <rect x="20" y="176" width="120" height="40" rx="10" fill="#294f3e"/>
   <g textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="16" fill="#213e35"><text x="170" y="46">Grandparent</text><text x="80" y="137">Parent</text><text x="260" y="137">Aunt or uncle</text><text x="260" y="202">Cousin</text><text x="80" y="202" fill="white">You</text></g>
  </svg>
 <div className="example-result"><span className="step">HOW ARE YOU RELATED?</span><strong>You and your cousin share a grandparent.</strong></div>
 <p className="example-caption">A fictional example. Your own tree shows confirmed family connections.</p>
  <p>Put faces to names. Share a memory. Help the next generation know where they belong.</p>
 </aside>;
}
