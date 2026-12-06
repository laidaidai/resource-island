import React from 'react';
import { Background } from 'animal-island-ui';
import type { BackgroundType } from 'animal-island-ui';
import forest from '../assets/images/forest-grove.svg?url';
import starry from '../assets/images/starry-camp.svg?url';
import coffee from '../assets/images/coffee-break.svg?url';
import sweet from '../assets/images/sweet-corner.svg?url';

/** 每个栏目一套底色：同一套组件，不同的岛 */
const TONE: Record<string, BackgroundType> = {
    home: 'dots-yellow',
    designs: 'dots-blue',
    timeline: 'dots-teal',
    motions: 'dots-purple',
    prompts: 'dots-orange',
    posts: 'dots-warm-peach-pink',
    skills: 'dots-lime-green',
    about: 'dots-brown',
    admin: 'dots-gray',
};

/** 少数栏目再压一张场景插画，低透明度铺在页脚上方 */
const SCENE: Record<string, string> = {
    home: forest,
    motions: starry,
    posts: coffee,
    about: sweet,
};

const Backdrop: React.FC<{ kind: string }> = ({ kind }) => {
    const scene = SCENE[kind];
    return (
        <div className="page-bg" aria-hidden="true">
            <Background type={TONE[kind] ?? 'dots-gray'} className="page-bg-pattern" />
            {scene && <img className="page-bg-scene" src={scene} alt="" />}
        </div>
    );
};

export default Backdrop;
