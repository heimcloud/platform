import type { Text } from '#lib/catalog.ts';

/** `free` stands without a frame, `screen` is a Neo window, `photo` sits on white. */
interface Shot { src: string; w: number; h: number; kind: 'free' | 'screen' | 'photo'; alt: Text }
export const SHOTS = {
	services: { src: '/images/neo/services-light.webp', w: 1760, h: 1280, kind: 'free',
		alt: { de: 'Neo im Browser und auf dem Handy: eine Liste der installierten Apps mit grünem Statuspunkt', en: 'Neo in a browser and on a phone: a list of installed apps, each with a green status dot' } },
	app: { src: '/images/neo/app-light.webp', w: 1660, h: 1008, kind: 'screen',
		alt: { de: 'Die Seite der Foto-App Immich in Neo, mit einem Schalter zum Einschalten', en: 'The page of the photo app Immich in Neo, with a switch to turn it on' } },
	versioning: { src: '/images/neo/versioning-light.webp', w: 1660, h: 1008, kind: 'screen',
		alt: { de: 'Der Versionsverlauf in Neo: jede Änderung mit Uhrzeit und dem System, das daraus entstand', en: 'The version timeline in Neo: every change with its time and the system built from it' } },
	access: { src: '/images/neo/access-light.webp', w: 1660, h: 1008, kind: 'screen',
		alt: { de: 'Die Zugangskarte in Neo: Linien vom Internet und vom Heimnetz durch die Firewall zu den Apps', en: 'The access map in Neo: lines from the internet and the home network through the firewall to the apps' } },
	guides: { src: '/images/neo/guides-light.webp', w: 1660, h: 1008, kind: 'screen',
		alt: { de: 'Die Anleitungen in Neo, zum Beispiel «Leave Google Photos» und «Block ads for the whole home»', en: 'The guides in Neo, for example “Leave Google Photos” and “Block ads for the whole home”' } },
	zimablade: { src: '/images/photos/zimablade-nas-kit.jpg', w: 1400, h: 1400, kind: 'photo',
		alt: { de: 'Das ZimaBlade NAS Kit: der kleine Server mit durchsichtigem Deckel, daneben Rahmen für zwei Festplatten, SATA-Kabel, Netzteil und Arbeitsspeicher', en: 'The ZimaBlade NAS Kit: the small server with a clear lid, next to a tray for two hard drives, a SATA cable, a power supply and memory' } },
	minipc: { src: '/images/photos/minipc.jpg', w: 1920, h: 1266, kind: 'photo',
		alt: { de: 'Ein flacher schwarzer Mini-PC mit zwei USB-Anschlüssen an der Vorderseite', en: 'A flat black mini PC with two USB ports on the front' } }
} as const satisfies Record<string, Shot>;
export type ShotId = keyof typeof SHOTS;
