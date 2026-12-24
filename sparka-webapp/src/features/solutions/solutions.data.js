import {
  BatteryCharging,
  Boxes,
  Camera,
  Car,
  Cctv,
  Container,
  Lightbulb,
  MapPinned,
  Network,
  Radio,
  ShieldCheck,
  Sparkles,
  Speaker,
  Warehouse,
  Wrench,
  Zap,
} from 'lucide-react';

// Each category can take an `image` (path under /public) that replaces its text on hover.
// Until Sparka sends product photos, the card shows its icon, large, on hover instead.

export const SOLUTION_CATEGORIES = [
  {
    icon: Camera,
    title: 'Safety, Cameras & Vision',
    text: 'Dash cameras, backup systems, visibility, driver assistance, and safety equipment.',
    examples: ['Forward & driver-facing cameras', 'Backup & blind-spot systems', 'Collision & driver assistance'],
  },
  {
    icon: MapPinned,
    title: 'GPS, Telematics & Connectivity',
    text: 'Tracking, fleet data, communications, and connected-vehicle solutions.',
    examples: ['Vehicle & asset tracking', 'Fleet data & reporting', 'In-vehicle connectivity'],
  },
  {
    icon: Lightbulb,
    title: 'Lighting & Electrical',
    text: 'Warning lights, work lighting, wiring, charging, power management, and accessories.',
    examples: ['Warning & beacon lighting', 'Work & scene lighting', 'Wiring & power distribution'],
  },
  {
    icon: Boxes,
    title: 'Racks, Storage & Upfitting',
    text: 'Shelving, partitions, tool storage, racks, cargo organization, and vehicle outfitting.',
    examples: ['Shelving & partitions', 'Ladder & cargo racks', 'Complete van build-outs'],
  },
  {
    icon: BatteryCharging,
    title: 'Power & Specialty Systems',
    text: 'Inverters, batteries, auxiliary power, and application-specific equipment.',
    examples: ['Inverters & auxiliary batteries', 'Charging solutions', 'Application-specific equipment'],
  },
  {
    icon: ShieldCheck,
    title: 'Security & Asset Protection',
    text: 'Vehicle security, alarms, asset monitoring, and theft-deterrent options.',
    examples: ['Alarms & immobilizers', 'Locks & access control', 'Asset monitoring'],
  },
  {
    icon: Wrench,
    title: 'Installation & Integration',
    text: 'Project planning, compatible components, coordinated installation, and verification.',
    examples: ['Compatibility planning', 'Coordinated installation', 'Quality verification'],
  },
];

// Shown in two extra rows when a visitor opens "And Much More". Wording is a placeholder
// until Sparka sends its list of low-voltage products and services.
export const MORE_CATEGORIES = [
  {
    icon: Cctv,
    title: 'Building & Warehouse Cameras',
    text: 'Surveillance cameras, recorders and remote viewing for sites, yards and warehouses.',
    examples: ['Indoor & outdoor cameras', 'Video recorders & storage', 'Remote viewing'],
  },
  {
    icon: Warehouse,
    title: 'Facility & Office Technology',
    text: 'Low-voltage technology for offices, shops and warehouse spaces.',
    examples: ['Access control & intercoms', 'Alarm & sensor systems', 'Office & shop upgrades'],
  },
  {
    icon: Network,
    title: 'Networking & Wi-Fi',
    text: 'Structured cabling, wireless coverage and connectivity for buildings and yards.',
    examples: ['Structured cabling', 'Wi-Fi coverage', 'Site connectivity'],
  },
  {
    icon: Radio,
    title: 'Communications & Two-Way Radio',
    text: 'Radios, in-vehicle communications and team connectivity in the field.',
    examples: ['Two-way radios', 'In-vehicle communications', 'Push-to-talk solutions'],
  },
  {
    icon: Speaker,
    title: 'Audio & Paging',
    text: 'PA, paging and audio systems for vehicles, sites and facilities.',
    examples: ['PA & paging systems', 'Sirens & speakers', 'Facility audio'],
  },
  {
    icon: Container,
    title: 'Trailers & Asset Tracking',
    text: 'Tracking, lighting and security for trailers, containers and equipment.',
    examples: ['Trailer tracking', 'Container & equipment monitoring', 'Trailer lighting'],
  },
  {
    icon: Zap,
    title: 'EV & Charging Infrastructure',
    text: 'Charging hardware and power planning for electric vehicles and equipment.',
    examples: ['Depot & workplace charging', 'Mobile charging', 'Power planning'],
  },
  {
    icon: Car,
    title: 'Single Vehicle Customization',
    text: 'One vehicle, done right: lighting, electronics and upgrades for a personal or work vehicle.',
    examples: ['Custom lighting & electronics', 'Audio & cameras', 'One-off builds'],
  },
];

// The last card: opens MORE_CATEGORIES, then points to "Tell us what you need".
export const MUCH_MORE = {
  icon: Sparkles,
  title: 'And Much More',
  text: "Have something unusual in mind? Tell us what you're trying to accomplish. We'll explore sourcing options.",
  openedText: "Still don't see it? Tell us what you're trying to accomplish and we'll explore sourcing options.",
  examples: ['Specialty & hard-to-find items', 'Multi-vendor projects', 'Supplies & accessories'],
};
