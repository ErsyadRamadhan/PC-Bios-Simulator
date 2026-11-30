export interface BetuahTvChannel {
  id: string;
  number: number;
  name: string;
  src: string;
}

export const BETUAH_TV_CHANNELS: readonly BetuahTvChannel[] = [
  { id: 'ch-1', number: 1, name: 'CH 01 - Channel 1', src: '/videos/tv/channel1.mp4' },
  { id: 'ch-2', number: 2, name: 'CH 02 - Channel 2', src: '/videos/tv/channel2.mp4' },
  { id: 'ch-3', number: 3, name: 'CH 03 - Channel 3', src: '/videos/tv/channel3.mp4' },
  { id: 'ch-4', number: 4, name: 'CH 04 - Channel 4', src: '/videos/tv/channel4.mp4' },
];
