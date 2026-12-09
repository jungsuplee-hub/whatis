// Seed data for the Polarion 2612 demo – "Drive Pilot" (Level 2+ ADAS) automotive project.
// All names, numbers and results are fictitious sample data.
import type {
  Baseline, Block, Build, Collection, Commit, DB, Doc, Feature, HistEntry, Link, MergeRequest, Page, Plan, Project,
  SavedQuery, Step, TestRecord, TestRun, TypeId, User, Variant, WorkItem, WorkRecord,
} from './model'

export const DB_VERSION = 9
export const ME = 'amorgan'

export const USERS: User[] = [
  { id: 'amorgan', name: 'Alex Morgan', role: 'Project Manager', email: 'alex.morgan@drivepilot.example', color: '#00A3A8', license: 'ALM', admin: true },
  { id: 'elarsson', name: 'Erik Larsson', role: 'System Architect', email: 'erik.larsson@drivepilot.example', color: '#6B5BD2', license: 'REQ' },
  { id: 'mpark', name: 'Mina Park', role: 'Software Engineer', email: 'mina.park@drivepilot.example', color: '#D9822B', license: 'ALM' },
  { id: 'dchen', name: 'David Chen', role: 'Test Engineer', email: 'david.chen@drivepilot.example', color: '#2E86C1', license: 'QA' },
  { id: 'srossi', name: 'Sofia Rossi', role: 'Functional Safety Manager', email: 'sofia.rossi@drivepilot.example', color: '#C0392B', license: 'ALM' },
  { id: 'hbecker', name: 'Hannah Becker', role: 'Quality Manager', email: 'hannah.becker@drivepilot.example', color: '#27AE60', license: 'ALM' },
  { id: 'rpatel', name: 'Raj Patel', role: 'Software Engineer', email: 'raj.patel@drivepilot.example', color: '#8E44AD', license: 'PRO' },
  { id: 'ytanaka', name: 'Yuki Tanaka', role: 'Customer Reviewer', email: 'yuki.tanaka@oem.example', color: '#7F8C8D', license: 'Reviewer' },
]

export const PROJECTS: Project[] = [
  { id: 'drivepilot', name: 'Drive Pilot', group: ['Automotive', 'ADAS'], prefix: 'DP', lead: 'amorgan', color: '#2A979A', template: 'V-Model (ISO 26262 / ASPICE)', description: 'Level 2+ driver assistance system (ACC, LKA, AEB, DMS) for the R1.0 SOP vehicle programme.' },
  { id: 'platform', name: 'ADAS Platform Library', group: ['Automotive', 'Library'], prefix: 'LIB', lead: 'elarsson', color: '#6B5BD2', template: 'Library', description: 'Reusable platform requirements, safety concepts and test specifications shared across ADAS programmes.' },
  { id: 'bms', name: 'Battery Management System', group: ['Automotive', 'E-Powertrain'], prefix: 'BMS', lead: 'srossi', color: '#D9822B', template: 'V-Model (ISO 26262 / ASPICE)', description: '800 V battery management system – cell supervision, SOC/SOH estimation and thermal protection.' },
  { id: 'evcharger', name: 'EV Charging Station', group: ['Automotive', 'E-Powertrain'], prefix: 'EVC', lead: 'hbecker', color: '#2E86C1', template: 'Agile (Scrum)', description: '350 kW DC fast charger – ISO 15118 plug & charge and grid integration.' },
]

const D = (s: string) => s + 'T09:30:00.000Z'
const days = (base: string, n: number) => { const d = new Date(base + 'T09:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString() }

type Spec = [id: string, type: TypeId, title: string, desc: string, status: string, sev: string, who: string, custom?: Record<string, string | number | boolean>, extra?: Partial<WorkItem>]

const SYS: Spec[] = [
  ['DP-101', 'systemrequirement', 'Set speed range', 'The system shall allow the driver to set a cruise speed between <b>30 km/h</b> and <b>180 km/h</b> in increments of 1 km/h (short press) and 10 km/h (long press).', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', verificationMethod: 'Test', component: 'ACC', targetVersion: 'R1.0' }],
  ['DP-102', 'systemrequirement', 'Time gap selection', 'The system shall provide four driver-selectable time gaps to the preceding vehicle: 1.0 s, 1.4 s, 1.8 s and 2.2 s. The last selected time gap shall be restored at ignition on.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', verificationMethod: 'Test', component: 'ACC', targetVersion: 'R1.0' }],
  ['DP-103', 'systemrequirement', 'Target vehicle following', 'When a target vehicle is detected in the ego lane within 200 m, the system shall regulate the vehicle speed so that the selected time gap is maintained with a steady-state error below 0.2 s.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', verificationMethod: 'Test', component: 'ACC', targetVersion: 'R1.0' }],
  ['DP-104', 'systemrequirement', 'Stop & Go', 'The system shall bring the vehicle to a standstill behind a stopping target vehicle and shall resume automatically if the target vehicle moves off within 3 s of standstill.', 'reviewed', 'should_have', 'elarsson', { asil: 'ASIL B', verificationMethod: 'Test', component: 'ACC', targetVersion: 'R1.0' }],
  ['DP-105', 'systemrequirement', 'Maximum deceleration authority', 'ACC-commanded deceleration shall not exceed <b>3.5 m/s²</b>. If a higher deceleration is required, the system shall issue a take-over request to the driver.', 'approved', 'must_have', 'srossi', { asil: 'ASIL C', verificationMethod: 'Test', component: 'ACC', targetVersion: 'R1.0' }],
  ['DP-106', 'systemrequirement', 'Lane detection availability', 'The system shall detect the left and right lane markings at vehicle speeds between 60 km/h and 180 km/h with a longitudinal detection range of at least 50 m.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', verificationMethod: 'Test', component: 'LKA', targetVersion: 'R1.0' }],
  ['DP-107', 'systemrequirement', 'Corrective steering torque', 'When the vehicle drifts towards a detected lane marking without an active turn indicator, the system shall apply a corrective steering torque of at most <b>3.0 Nm</b> until the vehicle is back in the lane centre.', 'reviewed', 'must_have', 'elarsson', { asil: 'ASIL C', verificationMethod: 'Test', component: 'LKA', targetVersion: 'R1.0' }],
  ['DP-108', 'systemrequirement', 'Hands-off detection', 'The system shall detect hands-off driving within 15 s and escalate visual, acoustic and haptic warnings until the driver takes back control.', 'draft', 'must_have', 'mpark', { asil: 'ASIL B', verificationMethod: 'Test', component: 'LKA', targetVersion: 'R1.0' }],
  ['DP-109', 'systemrequirement', 'Driver override of steering', 'The driver shall be able to override any LKA steering intervention at any time by applying a steering torque greater than 2.5 Nm.', 'approved', 'must_have', 'srossi', { asil: 'ASIL D', verificationMethod: 'Test', component: 'LKA', targetVersion: 'R1.0' }],
  ['DP-110', 'systemrequirement', 'Forward collision warning', 'The system shall issue an acoustic and visual forward collision warning when the time-to-collision (TTC) with a vehicle ahead falls below 2.6 s.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', verificationMethod: 'Test', component: 'AEB', targetVersion: 'R1.0' }],
  ['DP-111', 'systemrequirement', 'Autonomous emergency braking', 'If the driver does not react to the forward collision warning and the TTC falls below 1.4 s, the system shall autonomously apply full braking (≥ 9 m/s²).', 'approved', 'must_have', 'srossi', { asil: 'ASIL D', verificationMethod: 'Test', component: 'AEB', targetVersion: 'R1.0' }],
  ['DP-112', 'systemrequirement', 'Pedestrian detection', 'The system shall detect pedestrians crossing the vehicle path at vehicle speeds up to 60 km/h, in daylight and at night with low-beam illumination, and trigger the AEB function.', 'draft', 'must_have', 'mpark', { asil: 'ASIL D', verificationMethod: 'Test', component: 'AEB', targetVersion: 'R1.1' }],
  ['DP-113', 'systemrequirement', 'Cyclist detection', 'The system shall detect cyclists travelling longitudinally in the ego lane at relative speeds up to 50 km/h and trigger the AEB function.', 'draft', 'should_have', 'mpark', { asil: 'ASIL C', verificationMethod: 'Test', component: 'AEB', targetVersion: 'R1.1' }],
  ['DP-114', 'systemrequirement', 'False activation rate', 'The rate of false AEB activations shall be less than one per 1,000,000 km of driving in the target markets.', 'reviewed', 'must_have', 'srossi', { asil: 'ASIL D', verificationMethod: 'Analysis', component: 'AEB', targetVersion: 'R1.0' }],
  ['DP-115', 'systemrequirement', 'Driver drowsiness detection', 'The system shall detect driver drowsiness based on eyelid closure (PERCLOS) and head pose, and issue a drowsiness warning within 2 s of detection.', 'reviewed', 'should_have', 'rpatel', { asil: 'ASIL A', verificationMethod: 'Test', component: 'DMS', targetVersion: 'R1.0' }],
  ['DP-116', 'systemrequirement', 'Driver distraction warning', 'If the driver\'s gaze is off the road for more than 3 s at vehicle speeds above 50 km/h, the system shall issue a distraction warning.', 'draft', 'should_have', 'rpatel', { asil: 'ASIL A', verificationMethod: 'Test', component: 'DMS', targetVersion: 'R1.1' }],
  ['DP-117', 'systemrequirement', 'ACC status indication', 'The instrument cluster shall display the ACC status (off, standby, active, override) within 200 ms of a state change.', 'approved', 'should_have', 'mpark', { asil: 'QM', verificationMethod: 'Test', component: 'HMI', targetVersion: 'R1.0' }],
  ['DP-118', 'systemrequirement', 'Take-over request', 'The system shall issue a take-over request with escalating visual, acoustic and haptic warnings. The driver shall be given at least 4 s to take over control.', 'approved', 'must_have', 'srossi', { asil: 'ASIL B', verificationMethod: 'Test', component: 'HMI', targetVersion: 'R1.0' }],
  ['DP-119', 'systemrequirement', 'Warning presentation', 'The HMI should show warnings quickly and in a user-friendly way, and the most important warnings should be shown first if possible.', 'draft', 'should_have', 'mpark', { asil: 'QM', verificationMethod: 'Inspection', component: 'HMI', targetVersion: 'R1.0' }],
  ['DP-120', 'systemrequirement', 'System availability', 'The Drive Pilot functions shall be available for at least 99.5 % of the driving time on motorways under nominal weather conditions.', 'reviewed', 'should_have', 'elarsson', { asil: 'QM', verificationMethod: 'Analysis', component: 'Platform', targetVersion: 'R1.0' }],
  ['DP-121', 'systemrequirement', 'Sensor degradation handling', 'On detection of camera or radar degradation, the system shall inform the driver and transition to a safe degraded mode within 500 ms.', 'approved', 'must_have', 'srossi', { asil: 'ASIL C', verificationMethod: 'Test', component: 'Platform', targetVersion: 'R1.0' }],
  ['DP-122', 'systemrequirement', 'Over-the-air software update', 'The system software shall be updatable over the air. Update packages shall be signed and verified before installation in accordance with UN R156.', 'draft', 'should_have', 'rpatel', { asil: 'QM', verificationMethod: 'Demonstration', component: 'Security', targetVersion: 'R1.1' }],
  ['DP-123', 'systemrequirement', 'Authenticated actuation messages', 'All vehicle bus messages that request braking or steering actuation shall be authenticated using AUTOSAR SecOC with a freshness value.', 'draft', 'must_have', 'rpatel', { asil: 'ASIL D', verificationMethod: 'Test', component: 'Security', targetVersion: 'R1.0', cybersecurity: true }],
  ['DP-124', 'systemrequirement', 'Collision warning before impact', 'The system shall warn the driver acoustically and visually when a frontal collision is imminent, i.e. the time-to-collision is below 2.6 seconds.', 'draft', 'should_have', 'ytanaka', { asil: 'ASIL B', verificationMethod: 'Test', component: 'AEB', targetVersion: 'R1.1' }],
]

const SW: Spec[] = [
  ['DP-201', 'softwarerequirement', 'ACC speed controller', 'The ACC software component shall compute the target acceleration using a PI controller executed at 50 Hz with anti-windup.', 'approved', 'must_have', 'mpark', { asil: 'ASIL B', component: 'ACC' }],
  ['DP-202', 'softwarerequirement', 'Time-gap distance calculation', 'The software shall compute the desired distance as d = v · t<sub>gap</sub> + d<sub>0</sub> with d<sub>0</sub> = 4 m.', 'approved', 'must_have', 'mpark', { asil: 'ASIL B', component: 'ACC' }],
  ['DP-203', 'softwarerequirement', 'Target object selection', 'The software shall select the closest in-path object from the fused object list, considering the predicted ego trajectory and cut-in candidates.', 'approved', 'must_have', 'rpatel', { asil: 'ASIL B', component: 'ACC' }],
  ['DP-204', 'softwarerequirement', 'Standstill hold management', 'At standstill the software shall request the electronic parking brake if standstill lasts longer than 3 s and the driver has not confirmed resume.', 'reviewed', 'should_have', 'mpark', { asil: 'ASIL B', component: 'ACC' }],
  ['DP-205', 'softwarerequirement', 'Lane model estimation', 'The software shall estimate a clothoid lane model (offset, heading, curvature, curvature rate) from camera lane detections at 30 Hz.', 'approved', 'must_have', 'rpatel', { asil: 'ASIL B', component: 'LKA' }],
  ['DP-206', 'softwarerequirement', 'Steering torque request limiter', 'The software shall limit the LKA steering torque request to 3.0 Nm with a rate limit of 5 Nm/s.', 'reviewed', 'must_have', 'mpark', { asil: 'ASIL D', component: 'LKA' }],
  ['DP-207', 'softwarerequirement', 'Hands-on detection algorithm', 'The software shall detect hands-on using the capacitive steering wheel sensor, with steering torque as a fallback signal.', 'draft', 'must_have', 'rpatel', { asil: 'ASIL B', component: 'LKA' }],
  ['DP-208', 'softwarerequirement', 'TTC computation', 'The software shall compute the time-to-collision for each in-path object at 20 Hz, considering relative acceleration.', 'approved', 'must_have', 'mpark', { asil: 'ASIL D', component: 'AEB' }],
  ['DP-209', 'softwarerequirement', 'Brake request arbitration', 'The software shall arbitrate deceleration requests from ACC and AEB, giving AEB requests the highest priority.', 'approved', 'must_have', 'mpark', { asil: 'ASIL D', component: 'AEB' }],
  ['DP-210', 'softwarerequirement', 'Pedestrian classifier', 'The perception software shall classify pedestrians with a recall ≥ 99 % at a false positive rate ≤ 10⁻⁶ per frame.', 'draft', 'must_have', 'rpatel', { asil: 'ASIL D', component: 'AEB' }],
  ['DP-211', 'softwarerequirement', 'PERCLOS estimation', 'The DMS software shall estimate PERCLOS over a 60 s sliding window from the infrared driver camera.', 'reviewed', 'should_have', 'rpatel', { asil: 'ASIL A', component: 'DMS' }],
  ['DP-212', 'softwarerequirement', 'HMI state machine', 'The HMI software shall implement the Drive Pilot state machine (Off, Standby, Active, Override, Take-over) and publish state changes on the cluster bus.', 'approved', 'should_have', 'mpark', { asil: 'QM', component: 'HMI' }],
  ['DP-213', 'softwarerequirement', 'Sensor health monitor', 'The software shall monitor camera and radar health signals and report degradation to the mode manager within 100 ms.', 'approved', 'must_have', 'rpatel', { asil: 'ASIL C', component: 'Platform' }],
  ['DP-214', 'softwarerequirement', 'Secure boot and SecOC', 'The ECU software shall implement secure boot and SecOC message authentication for actuation messages.', 'draft', 'must_have', 'rpatel', { asil: 'ASIL D', component: 'Security' }],
]

const STC: Spec[] = [
  ['DP-301', 'systemtestcase', 'Verify set speed adjustment', 'Verify that the set speed can be adjusted within the specified range and increments.', 'approved', 'must_have', 'dchen', { testType: 'Functional', environment: 'Proving ground' }],
  ['DP-302', 'systemtestcase', 'Verify time gap selection', 'Verify that all four time gaps can be selected and are restored after ignition cycle.', 'approved', 'must_have', 'dchen', { testType: 'Functional', environment: 'HIL' }],
  ['DP-303', 'systemtestcase', 'Verify following of target vehicle', 'Verify steady-state time-gap control behind a target vehicle at constant and varying speeds.', 'approved', 'must_have', 'dchen', { testType: 'Functional', environment: 'Proving ground' }],
  ['DP-304', 'systemtestcase', 'Verify stop & go behaviour', 'Verify standstill and automatic resume behind a target vehicle.', 'reviewed', 'should_have', 'dchen', { testType: 'Functional', environment: 'Proving ground' }],
  ['DP-305', 'systemtestcase', 'Verify deceleration limit and take-over request', 'Verify that ACC deceleration is limited to 3.5 m/s² and a take-over request is issued when more deceleration is needed.', 'approved', 'must_have', 'dchen', { testType: 'Safety', environment: 'HIL' }],
  ['DP-306', 'systemtestcase', 'Verify lane detection range', 'Verify the lane detection range and availability across the specified speed range.', 'approved', 'must_have', 'dchen', { testType: 'Performance', environment: 'Proving ground' }],
  ['DP-307', 'systemtestcase', 'Verify corrective steering torque', 'Verify the corrective steering torque during lane departure without turn indicator.', 'approved', 'must_have', 'dchen', { testType: 'Safety', environment: 'Vehicle' }],
  ['DP-308', 'systemtestcase', 'Verify driver override of LKA', 'Verify that the driver can override the LKA intervention with a steering torque above 2.5 Nm.', 'approved', 'must_have', 'dchen', { testType: 'Safety', environment: 'Vehicle' }],
  ['DP-309', 'systemtestcase', 'Verify forward collision warning timing', 'Verify that the forward collision warning is issued at TTC ≤ 2.6 s (Euro NCAP CCRs scenario).', 'approved', 'must_have', 'dchen', { testType: 'Safety', environment: 'Proving ground' }],
  ['DP-310', 'systemtestcase', 'Verify AEB full braking (CCRs)', 'Verify autonomous full braking in Car-to-Car Rear stationary scenarios from 10 to 50 km/h.', 'approved', 'must_have', 'dchen', { testType: 'Safety', environment: 'Proving ground' }],
  ['DP-311', 'systemtestcase', 'Verify drowsiness warning', 'Verify the drowsiness warning with simulated PERCLOS levels on the driver monitoring test rig.', 'reviewed', 'should_have', 'dchen', { testType: 'Functional', environment: 'HIL' }],
  ['DP-312', 'systemtestcase', 'Verify ACC status indication latency', 'Verify that the ACC status is displayed within 200 ms of a state change.', 'approved', 'should_have', 'dchen', { testType: 'Performance', environment: 'HIL' }],
  ['DP-313', 'systemtestcase', 'Verify sensor degradation handling', 'Verify driver information and safe degraded mode when camera or radar is degraded.', 'approved', 'must_have', 'dchen', { testType: 'Safety', environment: 'HIL' }],
  ['DP-314', 'systemtestcase', 'Verify hands-off detection', 'Verify hands-off detection time and warning escalation.', 'draft', 'must_have', 'dchen', { testType: 'Functional', environment: 'Vehicle' }],
]
const SWTC: Spec[] = [
  ['DP-351', 'softwaretestcase', 'Speed controller step response (SIL)', 'Verify the PI controller step response in software-in-the-loop simulation.', 'approved', 'must_have', 'mpark', { testType: 'Functional', environment: 'SIL' }],
  ['DP-352', 'softwaretestcase', 'Time-gap distance boundary values', 'Verify the desired distance calculation at boundary speeds and time gaps.', 'approved', 'must_have', 'mpark', { testType: 'Functional', environment: 'SIL' }],
  ['DP-353', 'softwaretestcase', 'Target selection with cut-in', 'Verify target selection during cut-in and cut-out manoeuvres.', 'approved', 'must_have', 'rpatel', { testType: 'Functional', environment: 'SIL' }],
  ['DP-354', 'softwaretestcase', 'Lane model accuracy on curves', 'Verify lane model accuracy for curve radii down to 250 m.', 'approved', 'must_have', 'rpatel', { testType: 'Performance', environment: 'SIL' }],
  ['DP-355', 'softwaretestcase', 'Torque limiter saturation', 'Verify saturation and rate limitation of the steering torque request.', 'approved', 'must_have', 'mpark', { testType: 'Safety', environment: 'SIL' }],
  ['DP-356', 'softwaretestcase', 'TTC computation accuracy', 'Verify TTC accuracy against reference scenarios.', 'approved', 'must_have', 'mpark', { testType: 'Safety', environment: 'SIL' }],
  ['DP-357', 'softwaretestcase', 'Brake arbitration priority', 'Verify that AEB requests always override ACC requests.', 'approved', 'must_have', 'mpark', { testType: 'Safety', environment: 'SIL' }],
  ['DP-358', 'softwaretestcase', 'HMI state transitions', 'Verify all HMI state transitions and published bus signals.', 'approved', 'should_have', 'mpark', { testType: 'Functional', environment: 'SIL' }],
  ['DP-381', 'unittestcase', 'test_pi_controller_gains', 'Unit test of PI controller gain scheduling (GoogleTest).', 'approved', 'should_have', 'mpark', { testType: 'Unit', environment: 'CI' }],
  ['DP-382', 'unittestcase', 'test_ttc_zero_relative_speed', 'Unit test: TTC is infinite for zero relative speed (GoogleTest).', 'approved', 'should_have', 'mpark', { testType: 'Unit', environment: 'CI' }],
  ['DP-383', 'unittestcase', 'test_torque_rate_limit', 'Unit test of the torque request rate limiter (GoogleTest).', 'approved', 'should_have', 'mpark', { testType: 'Unit', environment: 'CI' }],
  ['DP-384', 'unittestcase', 'test_hmi_state_override', 'Unit test of the Override state transition (GoogleTest).', 'approved', 'should_have', 'mpark', { testType: 'Unit', environment: 'CI' }],
]

const RISK: Spec[] = [
  ['DP-401', 'risk', 'Unintended AEB activation (false positive)', 'A ghost object (e.g. a metal bridge or a manhole cover) is classified as an obstacle and triggers full braking.', 'inprogress', 'critical', 'srossi', { characteristic: 'Braking function', effect: 'Rear-end collision by following traffic', causes: 'Radar multipath reflection; missing camera confirmation', controls: 'Radar object existence probability threshold', severityRating: 9, occurrenceRating: 4, detectionRating: 5, recommendedActions: 'Add radar/camera plausibility check before full braking', takenActions: '', severityRatingNew: 9, occurrenceRatingNew: 2, detectionRatingNew: 3 }],
  ['DP-402', 'risk', 'Missed pedestrian detection at night', 'A pedestrian crossing the road at night with low-beam illumination is not detected.', 'open', 'blocker', 'srossi', { characteristic: 'Pedestrian AEB', effect: 'Collision with vulnerable road user', causes: 'Insufficient night training data; low contrast', controls: 'Night-time validation drives', severityRating: 10, occurrenceRating: 5, detectionRating: 6, recommendedActions: 'Extend training dataset with night scenes; add thermal validation', takenActions: 'Dataset extension in progress (DP-604)', severityRatingNew: 10, occurrenceRatingNew: 3, detectionRatingNew: 4 }],
  ['DP-403', 'risk', 'LKA torque exceeds driver override threshold', 'The corrective steering torque is higher than the torque a driver can comfortably override.', 'done', 'major', 'srossi', { characteristic: 'Lateral control', effect: 'Driver loses control authority', causes: 'Wrong limiter parameter', controls: 'Torque limiter with rate limit (DP-206)', severityRating: 8, occurrenceRating: 3, detectionRating: 4, recommendedActions: 'Verify limiter in HIL and vehicle', takenActions: 'Limiter verified in HIL', severityRatingNew: 8, occurrenceRatingNew: 2, detectionRatingNew: 2 }],
  ['DP-404', 'risk', 'ACC follows wrong target after cut-in', 'After a cut-in manoeuvre the ACC keeps following the previous target vehicle.', 'inprogress', 'major', 'elarsson', { characteristic: 'Longitudinal control', effect: 'Insufficient distance, harsh braking', causes: 'Late cut-in prediction', controls: 'Cut-in candidate tracking', severityRating: 7, occurrenceRating: 5, detectionRating: 5, recommendedActions: 'Improve cut-in prediction with lateral velocity', takenActions: '', severityRatingNew: 7, occurrenceRatingNew: 3, detectionRatingNew: 4 }],
  ['DP-405', 'risk', 'Safety warning masked by lower-priority message', 'A take-over request is hidden behind an infotainment pop-up on the cluster.', 'open', 'critical', 'mpark', { characteristic: 'HMI', effect: 'Driver does not react to take-over request', causes: 'Missing warning priority concept', controls: 'None', severityRating: 8, occurrenceRating: 4, detectionRating: 6, recommendedActions: 'Define warning priority matrix (DP-607)', takenActions: '', severityRatingNew: 8, occurrenceRatingNew: 2, detectionRatingNew: 3 }],
  ['DP-406', 'risk', 'Camera blinded by low sun', 'Low sun or glare causes loss of lane and object detection.', 'inprogress', 'major', 'rpatel', { characteristic: 'Perception', effect: 'Unexpected function loss', causes: 'Sensor saturation', controls: 'Degradation detection (DP-213)', severityRating: 7, occurrenceRating: 6, detectionRating: 3, recommendedActions: 'Low-sun detection and lens heating', takenActions: 'Lens heating implemented', severityRatingNew: 7, occurrenceRatingNew: 4, detectionRatingNew: 2 }],
  ['DP-407', 'risk', 'Delayed drowsiness warning', 'The drowsiness warning is issued too late due to the PERCLOS window length.', 'open', 'normal', 'rpatel', { characteristic: 'Driver monitoring', effect: 'Micro-sleep without warning', causes: 'Long averaging window', controls: 'Head pose fallback', severityRating: 6, occurrenceRating: 3, detectionRating: 5, recommendedActions: 'Adaptive PERCLOS window', takenActions: '', severityRatingNew: 6, occurrenceRatingNew: 2, detectionRatingNew: 4 }],
  ['DP-408', 'risk', 'Spoofed CAN brake request', 'An attacker injects brake request messages on the chassis CAN bus.', 'open', 'critical', 'rpatel', { characteristic: 'Cybersecurity', effect: 'Unintended braking', causes: 'Unauthenticated actuation messages', controls: 'Gateway firewall', severityRating: 10, occurrenceRating: 2, detectionRating: 7, recommendedActions: 'Implement SecOC (DP-609)', takenActions: '', severityRatingNew: 10, occurrenceRatingNew: 1, detectionRatingNew: 4 }],
]

const WORK: Spec[] = [
  ['DP-501', 'workpackage', 'ACC function development', 'Development of the Adaptive Cruise Control function incl. Stop & Go.', 'inprogress', 'major', 'mpark'],
  ['DP-502', 'workpackage', 'LKA function development', 'Development of the Lane Keeping Assist function.', 'inprogress', 'major', 'rpatel'],
  ['DP-503', 'workpackage', 'AEB Euro NCAP 2026 readiness', 'Upgrade of AEB perception and decision logic for Euro NCAP 2026 protocols.', 'open', 'critical', 'srossi'],
  ['DP-504', 'workpackage', 'HMI integration', 'Integration of Drive Pilot states and warnings into the instrument cluster.', 'inprogress', 'normal', 'mpark'],
  ['DP-601', 'task', 'Implement PI speed controller', 'Implement and tune the PI speed controller including anti-windup.', 'done', 'normal', 'mpark', {}, { estimate: 24, spent: 26, remaining: 0, resolution: 'Done' }],
  ['DP-602', 'task', 'Calibrate time gap table', 'Calibrate the time gap table on the proving ground.', 'inprogress', 'normal', 'mpark', {}, { estimate: 16, spent: 9, remaining: 7 }],
  ['DP-603', 'task', 'Integrate radar object list', 'Integrate the fused radar object list interface.', 'done', 'normal', 'rpatel', {}, { estimate: 12, spent: 12, remaining: 0, resolution: 'Done' }],
  ['DP-604', 'task', 'Extend pedestrian night training dataset', 'Collect and label 40,000 additional night-time pedestrian frames.', 'inprogress', 'critical', 'rpatel', {}, { estimate: 40, spent: 18, remaining: 22 }],
  ['DP-605', 'task', 'Add radar/camera plausibility check', 'Add a plausibility check between radar and camera before full braking.', 'open', 'critical', 'mpark', {}, { estimate: 20, spent: 0, remaining: 20 }],
  ['DP-606', 'task', 'Implement torque rate limiter', 'Implement the steering torque rate limiter (5 Nm/s).', 'done', 'major', 'mpark', {}, { estimate: 8, spent: 7, remaining: 0, resolution: 'Done' }],
  ['DP-607', 'task', 'Define warning priority matrix', 'Define the priority matrix for all cluster warnings and pop-ups.', 'open', 'major', 'mpark', {}, { estimate: 10, spent: 0, remaining: 10 }],
  ['DP-608', 'task', 'Set up AEB HIL test bench', 'Set up the hardware-in-the-loop bench for AEB scenarios.', 'done', 'normal', 'dchen', {}, { estimate: 30, spent: 34, remaining: 0, resolution: 'Done' }],
  ['DP-609', 'task', 'Implement SecOC for brake requests', 'Implement AUTOSAR SecOC for brake and steering request messages.', 'open', 'critical', 'rpatel', {}, { estimate: 24, spent: 0, remaining: 24 }],
  ['DP-610', 'task', 'Low-sun detection and lens heating', 'Implement low-sun detection and lens heating control.', 'done', 'major', 'rpatel', {}, { estimate: 16, spent: 15, remaining: 0, resolution: 'Done' }],
  ['DP-701', 'changerequest', 'Extend ACC set speed to 200 km/h for export markets', 'Customer request: extend the maximum ACC set speed to 200 km/h for markets without general speed limits.', 'open', 'normal', 'amorgan'],
  ['DP-702', 'changerequest', 'Adopt Euro NCAP 2026 AEB pedestrian protocol', 'Update AEB requirements and tests to the Euro NCAP 2026 pedestrian protocol (CPNA, CPFA, CPLA).', 'inprogress', 'critical', 'srossi'],
  ['DP-703', 'changerequest', 'Reduce hands-off detection time to 10 s', 'Align hands-off detection with the amended UN R79 regulation.', 'open', 'major', 'amorgan'],
  ['DP-801', 'issue', 'ACC overshoots set speed by 4 km/h downhill', 'On downhill slopes > 6 % the vehicle exceeds the set speed by up to 4 km/h before the controller reacts.', 'done', 'major', 'mpark', {}, { estimate: 6, spent: 5, remaining: 0, resolution: 'Done' }],
  ['DP-802', 'issue', 'Forward collision warning late in rain at night', 'In heavy rain at night the warning is issued at TTC 2.1 s instead of 2.6 s.', 'open', 'critical', 'rpatel', {}, { estimate: 12, spent: 0, remaining: 12 }],
  ['DP-803', 'issue', 'LKA oscillation on worn lane markings', 'The vehicle oscillates around the lane centre when lane markings are worn.', 'reopened', 'major', 'rpatel', {}, { estimate: 8, spent: 6, remaining: 4 }],
  ['DP-804', 'issue', 'HMI status icon flickers during override', 'The ACC icon flickers between Active and Override while the driver presses the accelerator.', 'done', 'minor', 'mpark', {}, { estimate: 2, spent: 2, remaining: 0, resolution: 'Done' }],
  ['DP-805', 'issue', 'Stop & Go resume delay exceeds 3 s', 'Automatic resume after standstill takes up to 3.8 s.', 'open', 'major', 'mpark', {}, { estimate: 5, spent: 0, remaining: 5 }],
  ['DP-806', 'issue', 'Drowsiness warning text truncated in Korean locale', 'The Korean text of the drowsiness warning is truncated on the 7" cluster.', 'open', 'minor', 'mpark', {}, { estimate: 1, spent: 0, remaining: 1 }],
  ['DP-851', 'testcase', 'Drive Pilot smoke test', 'Smoke test executed on every integration build of the Drive Pilot software.', 'approved', 'normal', 'dchen', { testType: 'Regression', environment: 'HIL' }],
]

const OTHER: Spec[] = [
  ['LIB-11', 'systemrequirement', 'Safe state definition', 'Each ADAS function shall define a safe state that can be reached within the fault tolerant time interval.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL D', component: 'Platform' }, { project: 'platform' }],
  ['LIB-12', 'systemrequirement', 'Driver take-over time budget', 'Take-over requests shall give the driver at least 4 s before the function deactivates.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', component: 'HMI' }, { project: 'platform' }],
  ['LIB-13', 'systemrequirement', 'Sensor fusion latency budget', 'The end-to-end latency from sensor measurement to fused object list shall not exceed 120 ms.', 'approved', 'must_have', 'elarsson', { asil: 'ASIL B', component: 'Platform' }, { project: 'platform' }],
  ['LIB-14', 'systemrequirement', 'Warning escalation concept', 'Warnings shall escalate from visual to acoustic to haptic stages with defined timing.', 'approved', 'should_have', 'elarsson', { asil: 'QM', component: 'HMI' }, { project: 'platform' }],
  ['LIB-15', 'systemrequirement', 'Cybersecurity baseline (ISO/SAE 21434)', 'All ADAS ECUs shall implement the cybersecurity baseline controls of ISO/SAE 21434.', 'approved', 'must_have', 'rpatel', { asil: 'QM', component: 'Security' }, { project: 'platform' }],
  ['BMS-1', 'systemrequirement', 'Cell voltage monitoring', 'The BMS shall measure every cell voltage with an accuracy of ±2 mV at 10 Hz.', 'approved', 'must_have', 'srossi', { asil: 'ASIL C' }, { project: 'bms' }],
  ['BMS-2', 'systemrequirement', 'State of charge estimation', 'The BMS shall estimate the state of charge with an error below 3 % over the full temperature range.', 'reviewed', 'must_have', 'srossi', { asil: 'QM' }, { project: 'bms' }],
  ['BMS-3', 'systemrequirement', 'Thermal runaway detection', 'The BMS shall detect a thermal runaway event within 1 s and open the main contactors.', 'approved', 'must_have', 'srossi', { asil: 'ASIL D' }, { project: 'bms' }],
  ['BMS-4', 'systemtestcase', 'Verify cell voltage accuracy', 'Verify the cell voltage measurement accuracy on the battery emulator.', 'approved', 'must_have', 'dchen', {}, { project: 'bms' }],
  ['BMS-5', 'issue', 'SOC jumps after cold start', 'The SOC estimate jumps by 4 % after a cold start below −20 °C.', 'open', 'major', 'rpatel', {}, { project: 'bms' }],
  ['EVC-1', 'systemrequirement', 'ISO 15118 Plug & Charge', 'The charger shall support ISO 15118-20 Plug & Charge authentication.', 'approved', 'must_have', 'hbecker', {}, { project: 'evcharger' }],
  ['EVC-2', 'task', 'Implement OCPP 2.0.1 backend connection', 'Connect the charger to the charge point management system via OCPP 2.0.1.', 'inprogress', 'normal', 'rpatel', {}, { project: 'evcharger' }],
]

const LINKS: [string, string, string][] = [
  // refines (SW -> SYS, SYS -> LIB)
  ['DP-201', 'refines', 'DP-101'], ['DP-201', 'refines', 'DP-103'], ['DP-202', 'refines', 'DP-102'], ['DP-203', 'refines', 'DP-103'], ['DP-204', 'refines', 'DP-104'],
  ['DP-205', 'refines', 'DP-106'], ['DP-206', 'refines', 'DP-107'], ['DP-206', 'refines', 'DP-109'], ['DP-207', 'refines', 'DP-108'], ['DP-208', 'refines', 'DP-110'],
  ['DP-208', 'refines', 'DP-111'], ['DP-209', 'refines', 'DP-111'], ['DP-209', 'refines', 'DP-105'], ['DP-210', 'refines', 'DP-112'], ['DP-211', 'refines', 'DP-115'],
  ['DP-212', 'refines', 'DP-117'], ['DP-212', 'refines', 'DP-118'], ['DP-213', 'refines', 'DP-121'], ['DP-214', 'refines', 'DP-122'], ['DP-214', 'refines', 'DP-123'],
  ['DP-121', 'refines', 'LIB-11'], ['DP-118', 'refines', 'LIB-12'], ['DP-118', 'refines', 'LIB-14'], ['DP-123', 'refines', 'LIB-15'],
  // verifies
  ['DP-301', 'verifies', 'DP-101'], ['DP-302', 'verifies', 'DP-102'], ['DP-303', 'verifies', 'DP-103'], ['DP-304', 'verifies', 'DP-104'], ['DP-305', 'verifies', 'DP-105'],
  ['DP-305', 'verifies', 'DP-118'], ['DP-306', 'verifies', 'DP-106'], ['DP-307', 'verifies', 'DP-107'], ['DP-308', 'verifies', 'DP-109'], ['DP-309', 'verifies', 'DP-110'],
  ['DP-310', 'verifies', 'DP-111'], ['DP-311', 'verifies', 'DP-115'], ['DP-312', 'verifies', 'DP-117'], ['DP-313', 'verifies', 'DP-121'], ['DP-314', 'verifies', 'DP-108'],
  ['DP-351', 'verifies', 'DP-201'], ['DP-352', 'verifies', 'DP-202'], ['DP-353', 'verifies', 'DP-203'], ['DP-354', 'verifies', 'DP-205'], ['DP-355', 'verifies', 'DP-206'],
  ['DP-356', 'verifies', 'DP-208'], ['DP-357', 'verifies', 'DP-209'], ['DP-358', 'verifies', 'DP-212'], ['DP-381', 'verifies', 'DP-201'], ['DP-382', 'verifies', 'DP-208'],
  ['DP-383', 'verifies', 'DP-206'], ['DP-384', 'verifies', 'DP-212'], ['BMS-4', 'verifies', 'BMS-1'],
  // risks
  ['DP-401', 'assesses', 'DP-111'], ['DP-401', 'assesses', 'DP-114'], ['DP-402', 'assesses', 'DP-112'], ['DP-403', 'assesses', 'DP-107'], ['DP-403', 'assesses', 'DP-109'],
  ['DP-404', 'assesses', 'DP-103'], ['DP-405', 'assesses', 'DP-119'], ['DP-405', 'assesses', 'DP-118'], ['DP-406', 'assesses', 'DP-121'], ['DP-406', 'assesses', 'DP-106'],
  ['DP-407', 'assesses', 'DP-115'], ['DP-408', 'assesses', 'DP-123'],
  ['DP-604', 'mitigates', 'DP-402'], ['DP-605', 'mitigates', 'DP-401'], ['DP-606', 'mitigates', 'DP-403'], ['DP-607', 'mitigates', 'DP-405'], ['DP-609', 'mitigates', 'DP-408'], ['DP-610', 'mitigates', 'DP-406'],
  // implementation
  ['DP-601', 'implements', 'DP-501'], ['DP-602', 'implements', 'DP-501'], ['DP-603', 'implements', 'DP-501'], ['DP-606', 'implements', 'DP-502'], ['DP-610', 'implements', 'DP-502'],
  ['DP-604', 'implements', 'DP-503'], ['DP-605', 'implements', 'DP-503'], ['DP-608', 'implements', 'DP-503'], ['DP-607', 'implements', 'DP-504'],
  ['DP-501', 'implements', 'DP-101'], ['DP-501', 'implements', 'DP-103'], ['DP-502', 'implements', 'DP-107'], ['DP-503', 'implements', 'DP-112'], ['DP-504', 'implements', 'DP-117'],
  // change requests / issues
  ['DP-701', 'tracks', 'DP-101'], ['DP-702', 'tracks', 'DP-112'], ['DP-702', 'tracks', 'DP-113'], ['DP-703', 'tracks', 'DP-108'],
  ['DP-801', 'triggered_by', 'DP-301'], ['DP-801', 'affects', 'DP-101'], ['DP-802', 'triggered_by', 'DP-309'], ['DP-802', 'affects', 'DP-110'],
  ['DP-803', 'triggered_by', 'DP-307'], ['DP-803', 'affects', 'DP-107'], ['DP-804', 'triggered_by', 'DP-312'], ['DP-805', 'triggered_by', 'DP-304'], ['DP-805', 'affects', 'DP-104'],
  ['DP-806', 'affects', 'DP-115'], ['DP-851', 'verifies', 'DP-501'], ['BMS-5', 'affects', 'BMS-2'],
]

const STEPS: Record<string, Step[]> = {
  'DP-301': [
    { step: 'Drive at 80 km/h on a straight test track and activate ACC with the SET button.', expected: 'ACC becomes active; set speed 80 km/h is shown in the cluster.' },
    { step: 'Short-press the "+" button five times.', expected: 'Set speed increases to 85 km/h in 1 km/h steps.' },
    { step: 'Long-press the "+" button twice.', expected: 'Set speed increases to 100 km/h in 10 km/h steps.' },
    { step: 'Try to set a speed above 180 km/h and below 30 km/h.', expected: 'Set speed is limited to the range 30–180 km/h.' },
  ],
  'DP-303': [
    { step: 'Activate ACC at 100 km/h with time gap 1.8 s behind a target vehicle driving 80 km/h.', expected: 'Ego vehicle decelerates smoothly and follows the target.' },
    { step: 'Target vehicle accelerates to 95 km/h.', expected: 'Time gap remains 1.8 s ± 0.2 s.' },
    { step: 'Target vehicle changes lane.', expected: 'Ego vehicle accelerates back to the set speed.' },
  ],
  'DP-307': [
    { step: 'Drive at 100 km/h with LKA active and drift towards the right lane marking without turn indicator.', expected: 'Corrective steering torque is applied.' },
    { step: 'Measure the steering torque with the steering robot.', expected: 'Maximum corrective torque ≤ 2.5 Nm.' },
    { step: 'Repeat with turn indicator active.', expected: 'No corrective steering torque is applied.' },
  ],
  'DP-309': [
    { step: 'Approach a stationary target at 50 km/h (CCRs) without braking.', expected: 'Forward collision warning (acoustic + visual) is issued.' },
    { step: 'Record the TTC at the warning onset.', expected: 'TTC at warning ≥ 2.6 s − 0.1 s tolerance.' },
    { step: 'Repeat at night in simulated rain (HIL).', expected: 'Warning timing is unchanged.' },
  ],
  'DP-310': [
    { step: 'Approach a stationary soft target at 20 km/h without driver input.', expected: 'AEB applies full braking; no collision.' },
    { step: 'Repeat at 30, 40 and 50 km/h.', expected: 'Collision avoided or impact speed reduced by ≥ 40 km/h.' },
    { step: 'Check the event data recorder.', expected: 'AEB event with TTC and deceleration is logged.' },
  ],
}

const TC_LINKS: Record<string, { id: string; name: string; type: string; rev: string }[]> = {
  'DP-103': [{ id: '000231', name: 'Front Radar Sensor ARS540', type: 'Item Revision', rev: 'B' }],
  'DP-106': [{ id: '000245', name: 'Mono Camera MFC525', type: 'Item Revision', rev: 'A' }],
  'DP-109': [{ id: '000410', name: 'EPS Steering Rack Assembly', type: 'Item Revision', rev: 'A' }],
  'DP-111': [{ id: '000312', name: 'Brake Control Unit ESP 9.3', type: 'Item Revision', rev: 'C' }, { id: '000231', name: 'Front Radar Sensor ARS540', type: 'Item Revision', rev: 'B' }],
  'DP-115': [{ id: '000518', name: 'Driver Monitoring IR Camera', type: 'Item Revision', rev: 'A' }],
  'DP-121': [{ id: '000245', name: 'Mono Camera MFC525', type: 'Item Revision', rev: 'A' }, { id: '000231', name: 'Front Radar Sensor ARS540', type: 'Item Revision', rev: 'B' }],
}

function genericSteps(w: WorkItem): Step[] {
  return [
    { step: 'Prepare the test environment (' + (w.custom.environment || 'HIL') + ') and load the Drive Pilot software under test.', expected: 'Environment ready; software version logged.' },
    { step: 'Execute the scenario described in "' + w.title + '".', expected: 'Behaviour matches the verified requirement.' },
    { step: 'Record measurements and attach logs.', expected: 'Measurement data stored with the test record.' },
  ]
}

function buildItems() {
  const items: Record<string, WorkItem> = {}
  const all = [...SYS, ...SW, ...STC, ...SWTC, ...RISK, ...WORK, ...OTHER]
  all.forEach(([id, type, title, desc, status, sev, who, custom = {}, extra = {}], i) => {
    const created = days('2026-08-04', Math.floor(i * 1.3))
    const updated = days('2026-11-10', (i * 7) % 29)
    const w: WorkItem = {
      id, project: 'drivepilot', type, title, description: desc, status, severity: sev,
      priority: sev === 'must_have' || sev === 'critical' || sev === 'blocker' ? 'high' : sev === 'minor' || sev === 'trivial' || sev === 'nice_to_have' ? 'low' : 'medium',
      assignee: [who], author: type === 'systemrequirement' ? 'elarsson' : type === 'issue' ? 'dchen' : who, created, updated,
      plannedIn: [], custom: { ...custom }, comments: [], attachments: [], hyperlinks: [], approvals: [], watchers: [who], ...extra,
    }
    if (TC_LINKS[id]) w.tcLinks = TC_LINKS[id]
    items[id] = w
  })
  Object.values(items).forEach(w => {
    if (w.type === 'systemtestcase' || w.type === 'softwaretestcase' || w.type === 'testcase') w.steps = STEPS[w.id] || genericSteps(w)
  })
  // conversations, approvals, attachments and hyperlinks that make the demo feel lived-in
  const c = (id: string, author: string, date: string, text: string, replies: [string, string, string][] = [], resolved = false) => ({ id: 'c' + id + date, author, date: D(date), text, resolved, replies: replies.map(([a, d, t]) => ({ id: 'r' + a + d, author: a, date: D(d), text: t, replies: [] })) })
  items['DP-107'].comments = [c('107', 'srossi', '2026-11-24', 'Raised the limit from 2.5 Nm to 3.0 Nm after the vehicle clinic. @Erik please confirm the limiter (DP-206) and the test DP-307 are updated.', [['elarsson', '2026-11-25', 'Limiter is updated. DP-307 still uses the old 2.5 Nm acceptance criterion – link is marked suspect.']])]
  items['DP-112'].comments = [c('112', 'srossi', '2026-11-18', 'Euro NCAP 2026 requires the CPNA night scenario. Please align with change request DP-702.'), c('112b', 'mpark', '2026-11-27', 'Night dataset extension (DP-604) is running; expect recall numbers in Sprint 26.')]
  items['DP-119'].comments = [c('119', 'hbecker', '2026-12-02', 'This requirement is not testable – "quickly" and "user-friendly" are not measurable. Please rework before review.')]
  items['DP-802'].comments = [c('802', 'dchen', '2026-12-03', 'Reproduced on HIL with rain model level 4. Log attached.')]
  items['DP-104'].approvals = [{ user: 'srossi', status: 'approved', date: D('2026-12-01') }, { user: 'hbecker', status: 'waiting' }, { user: 'amorgan', status: 'waiting' }]
  items['DP-107'].approvals = [{ user: 'elarsson', status: 'approved', date: D('2026-11-26') }, { user: 'amorgan', status: 'waiting' }]
  items['DP-114'].approvals = [{ user: 'srossi', status: 'waiting' }, { user: 'amorgan', status: 'waiting' }]
  items['DP-120'].approvals = [{ user: 'hbecker', status: 'approved', date: D('2026-11-30') }, { user: 'ytanaka', status: 'disapproved', date: D('2026-12-01') }]
  items['DP-101'].signatures = [{ user: 'elarsson', meaning: 'Reviewed', date: D('2026-10-09') }, { user: 'srossi', meaning: 'Approved', date: D('2026-10-12') }]
  items['DP-802'].attachments = [{ id: 'a1', name: 'HIL_rain_night_run42.mf4', size: 18874368, author: 'dchen', date: D('2026-12-03') }, { id: 'a2', name: 'fcw_timing_plot.png', size: 184320, author: 'dchen', date: D('2026-12-03') }]
  items['DP-111'].attachments = [{ id: 'a3', name: 'AEB_decision_logic.pdf', size: 1258291, author: 'srossi', date: D('2026-09-22') }]
  items['DP-111'].hyperlinks = [{ role: 'reference', url: 'https://www.euroncap.com/en/for-engineers/protocols/' }]
  items['DP-123'].hyperlinks = [{ role: 'reference', url: 'https://www.autosar.org/' }]
  items['DP-801'].watchers = ['mpark', 'amorgan', 'dchen']
  ;['DP-101', 'DP-107', 'DP-112', 'DP-802'].forEach(id => { if (!items[id].watchers.includes(ME)) items[id].watchers.push(ME) })
  items['DP-112'].due = D('2027-01-29'); items['DP-605'].due = D('2026-12-12'); items['DP-802'].due = D('2026-12-11'); items['DP-609'].due = D('2026-12-23')
  items['DP-123'].categories = ['Cybersecurity']; items['DP-122'].categories = ['Cybersecurity', 'OTA']
  return items
}

function block(id: string, b: Omit<Block, 'id'>): Block { return { id, ...b } as Block }
const H = (id: string, level: number, text: string) => block(id, { kind: 'h', level, text } as Omit<Block, 'id'>)
const P = (id: string, html: string) => block(id, { kind: 'p', html } as Omit<Block, 'id'>)
const W = (wi: string) => block('b-' + wi, { kind: 'wi', wi } as Omit<Block, 'id'>)

function buildDocs(): Record<string, Doc> {
  const base = { project: 'drivepilot', author: 'elarsson', created: D('2026-08-10'), updated: D('2026-12-05'), comments: [], signatures: [] }
  const docs: Doc[] = [
    {
      ...base, id: 'srs', space: 'Requirements', title: 'System Requirements Specification', docType: 'requirements', status: 'inReview',
      blocks: [
        block('toc', { kind: 'toc' } as Omit<Block, 'id'>),
        H('h1', 1, 'Introduction'),
        P('p1', 'This System Requirements Specification (SRS) defines the system-level requirements of the <b>Drive Pilot</b> Level 2+ driver assistance system for the R1.0 SOP vehicle programme. Requirements are derived from the stakeholder needs and the ADAS Platform Library and are traced to system tests, software requirements and the DFMEA.'),
        H('h1a', 2, 'Abbreviations'),
        block('t1', { kind: 'table', caption: 'Table 1 – Abbreviations', rows: [['Term', 'Definition'], ['ACC', 'Adaptive Cruise Control'], ['LKA', 'Lane Keeping Assist'], ['AEB', 'Automatic Emergency Braking'], ['DMS', 'Driver Monitoring System'], ['TTC', 'Time-to-collision'], ['ASIL', 'Automotive Safety Integrity Level (ISO 26262)']] } as Omit<Block, 'id'>),
        H('h2', 1, 'Adaptive Cruise Control (ACC)'), W('DP-101'), W('DP-102'), W('DP-103'), W('DP-104'), W('DP-105'),
        H('h3', 1, 'Lane Keeping Assist (LKA)'), W('DP-106'), W('DP-107'), W('DP-108'), W('DP-109'),
        H('h4', 1, 'Automatic Emergency Braking (AEB)'), W('DP-110'), W('DP-111'), W('DP-112'), W('DP-113'), W('DP-114'), W('DP-124'),
        H('h5', 1, 'Driver Monitoring'), W('DP-115'), W('DP-116'),
        H('h6', 1, 'HMI and Warnings'), W('DP-117'), W('DP-118'), W('DP-119'),
        H('h7', 1, 'Non-functional Requirements'), H('h7a', 2, 'Availability and Robustness'), W('DP-120'), W('DP-121'), H('h7b', 2, 'Security and Software Update'), W('DP-122'), W('DP-123'),
      ],
      comments: [
        { id: 'dc1', block: 'b-DP-119', author: 'hbecker', date: D('2026-12-02'), text: 'Not measurable – please quantify the warning latency and the priority rules.', replies: [{ id: 'dcr1', author: 'mpark', date: D('2026-12-03'), text: 'Agreed, will rework with the priority matrix from DP-607.', replies: [] }] },
        { id: 'dc2', block: 'b-DP-124', author: 'elarsson', date: D('2026-12-04'), text: 'Looks like a duplicate of DP-110 – can we merge?', replies: [] },
        { id: 'dc3', block: 'p1', author: 'ytanaka', date: D('2026-11-21'), text: 'Please reference the OEM stakeholder requirements document version 3.2.', replies: [], resolved: true },
      ],
      signatures: [{ user: 'srossi', status: 'signed', date: D('2026-12-04'), meaning: 'Reviewed – functional safety' }, { user: 'hbecker', status: 'waiting' }, { user: 'amorgan', status: 'waiting' }],
    },
    {
      ...base, id: 'swrs', space: 'Design', title: 'Software Requirements Specification', docType: 'requirements', status: 'draft', author: 'mpark',
      blocks: [
        H('s1', 1, 'Introduction'), P('sp1', 'This document specifies the software requirements of the Drive Pilot ECU application software. Each software requirement refines one or more system requirements of the SRS.'),
        H('s2', 1, 'Longitudinal Control'), W('DP-201'), W('DP-202'), W('DP-203'), W('DP-204'), W('DP-209'),
        H('s3', 1, 'Lateral Control'), W('DP-205'), W('DP-206'), W('DP-207'),
        H('s4', 1, 'Perception and Monitoring'), W('DP-208'), W('DP-210'), W('DP-211'), W('DP-213'),
        H('s5', 1, 'HMI'), W('DP-212'), H('s6', 1, 'Security'), W('DP-214'),
      ],
    },
    {
      ...base, id: 'sts', space: 'Requirements', title: 'System Test Specification', docType: 'testspec', status: 'published', author: 'dchen',
      blocks: [
        H('t1', 1, 'Test Strategy'), P('tp1', 'System tests are executed on the HIL bench, on the proving ground and in the vehicle. Safety-relevant scenarios follow the Euro NCAP 2026 protocols. Each test case verifies one or more system requirements.'),
        H('t2', 1, 'ACC Tests'), W('DP-301'), W('DP-302'), W('DP-303'), W('DP-304'), W('DP-305'),
        H('t3', 1, 'LKA Tests'), W('DP-306'), W('DP-307'), W('DP-308'), W('DP-314'),
        H('t4', 1, 'AEB Tests'), W('DP-309'), W('DP-310'), H('t5', 1, 'DMS and HMI Tests'), W('DP-311'), W('DP-312'), H('t6', 1, 'Robustness Tests'), W('DP-313'),
      ],
      signatures: [{ user: 'dchen', status: 'signed', date: D('2026-11-20'), meaning: 'Authored' }, { user: 'hbecker', status: 'signed', date: D('2026-11-21'), meaning: 'Approved – quality' }],
    },
    {
      ...base, id: 'swts', space: 'Design', title: 'Software Test Specification', docType: 'testspec', status: 'draft', author: 'mpark',
      blocks: [H('u1', 1, 'SIL Tests'), W('DP-351'), W('DP-352'), W('DP-353'), W('DP-354'), W('DP-355'), W('DP-356'), W('DP-357'), W('DP-358'), H('u2', 1, 'Unit Tests'), W('DP-381'), W('DP-382'), W('DP-383'), W('DP-384')],
    },
    {
      ...base, id: 'dfmea', space: 'Risks', title: 'DFMEA – Drive Pilot', docType: 'risk', status: 'draft', author: 'srossi', mode: 'sheet',
      blocks: [H('r1', 1, 'Scope'), P('rp1', 'Design FMEA of the Drive Pilot system according to the AIAG & VDA FMEA handbook. Ratings use the 1–10 scale; RPN = Severity × Occurrence × Detection.'), H('r2', 1, 'Failure Modes'), W('DP-401'), W('DP-402'), W('DP-403'), W('DP-404'), W('DP-405'), W('DP-406'), W('DP-407'), W('DP-408')],
    },
    {
      ...base, id: 'concept', space: '_default', title: 'Drive Pilot System Concept', docType: 'generic', status: 'approved', author: 'elarsson',
      blocks: [
        H('c1', 1, 'System Context'),
        P('cp1', 'The Drive Pilot ECU fuses the front radar and the mono camera into an object and lane model. The ACC, LKA and AEB functions request longitudinal and lateral actuation from the brake and steering systems. The HMI informs the driver through the instrument cluster.'),
        block('dg1', { kind: 'diagram', title: 'Figure 1 – Drive Pilot system context', nodes: [
          { id: 'n1', label: 'Front Radar', x: 30, y: 30, tone: 'sensor' }, { id: 'n2', label: 'Mono Camera', x: 30, y: 120, tone: 'sensor' }, { id: 'n3', label: 'IR Driver Camera', x: 30, y: 210, tone: 'sensor' },
          { id: 'n4', label: 'Sensor Fusion', x: 230, y: 75, tone: 'ecu' }, { id: 'n5', label: 'ACC / AEB', x: 430, y: 30, tone: 'fn' }, { id: 'n6', label: 'LKA', x: 430, y: 120, tone: 'fn' }, { id: 'n7', label: 'DMS', x: 430, y: 210, tone: 'fn' },
          { id: 'n8', label: 'Brake System', x: 630, y: 30, tone: 'act' }, { id: 'n9', label: 'Steering (EPS)', x: 630, y: 120, tone: 'act' }, { id: 'n10', label: 'Instrument Cluster', x: 630, y: 210, tone: 'act' },
        ], edges: [['n1', 'n4'], ['n2', 'n4'], ['n4', 'n5'], ['n4', 'n6'], ['n3', 'n7'], ['n5', 'n8'], ['n6', 'n9'], ['n7', 'n10'], ['n5', 'n10']] } as Omit<Block, 'id'>),
        H('c2', 1, 'Longitudinal Control Law'),
        P('cp2', 'The ACC speed controller (DP-201) computes the requested acceleration from the speed and distance errors:'),
        block('f1', { kind: 'formula', tex: 'a_req = Kp · e_v + Ki · ∫ e_v dt   with   e_v = v_set − v_ego', caption: 'Equation 1 – PI control law' } as Omit<Block, 'id'>),
        P('cp3', 'The desired distance to the target vehicle follows d = v · t_gap + d₀ (DP-202).'),
      ],
    },
    {
      ...base, id: 'glossary', space: '_default', title: 'Project Glossary', docType: 'generic', status: 'published', author: 'amorgan',
      blocks: [H('g1', 1, 'Glossary'), block('gt', { kind: 'table', rows: [['Term', 'Definition', 'Source'], ['ODD', 'Operational design domain', 'ISO 34503'], ['FTTI', 'Fault tolerant time interval', 'ISO 26262-1'], ['SOTIF', 'Safety of the intended functionality', 'ISO 21448'], ['CCRs', 'Car-to-Car Rear stationary', 'Euro NCAP'], ['PERCLOS', 'Percentage of eyelid closure over time', 'NHTSA']] } as Omit<Block, 'id'>)],
    },
    {
      ...base, id: 'bms-srs', project: 'bms', space: 'Requirements', title: 'BMS Requirements Specification', docType: 'requirements', status: 'draft', author: 'srossi',
      blocks: [H('b1', 1, 'Cell Supervision'), W('BMS-1'), W('BMS-3'), H('b2', 1, 'Estimation'), W('BMS-2')],
    },
    {
      ...base, id: 'lib-safety', project: 'platform', space: 'Platform', title: 'ADAS Platform Safety Requirements', docType: 'requirements', status: 'published', author: 'elarsson',
      blocks: [H('l1', 1, 'Safety Concept'), W('LIB-11'), W('LIB-12'), W('LIB-13'), H('l2', 1, 'HMI and Security'), W('LIB-14'), W('LIB-15')],
    },
  ]
  const out: Record<string, Doc> = {}
  docs.forEach(d => { out[d.id] = d })
  return out
}

function buildPages(): Record<string, Page> {
  const base = { project: 'drivepilot', author: 'amorgan', updated: D('2026-12-01'), space: 'Reports', kind: 'report' as const }
  const pages: Page[] = [
    { ...base, id: 'home', space: '_default', title: 'Drive Pilot – Project Dashboard', widgets: [
      { id: 'w1', kind: 'counts', title: 'Project at a glance', span: 3 },
      { id: 'w2', kind: 'pie', title: 'System Requirements by Status', query: 'type:systemrequirement', field: 'status' },
      { id: 'w3', kind: 'coverage', title: 'Requirements Verification Coverage' },
      { id: 'w4', kind: 'plan', title: 'Current Sprint', plan: 'sprint-25' },
      { id: 'w5', kind: 'testruns', title: 'Latest Test Runs', span: 2 },
      { id: 'w6', kind: 'bar', title: 'Open Issues by Severity', query: 'type:issue AND NOT status:(done OR verified OR rejected)', field: 'severity' },
      { id: 'w7', kind: 'docs', title: 'Documents', span: 2 },
      { id: 'w8', kind: 'activity', title: 'Activity Stream' },
    ] },
    { ...base, id: 'coverage', space: 'Requirements', title: 'Requirements Coverage Report', widgets: [
      { id: 'c1', kind: 'coverage', title: 'Verification Coverage' },
      { id: 'c2', kind: 'pie', title: 'Requirements by ASIL', query: 'type:systemrequirement', field: 'asil' },
      { id: 'c3', kind: 'bar', title: 'Requirements by Component', query: 'type:systemrequirement', field: 'component' },
      { id: 'c4', kind: 'trace', title: 'Traceability Table Plus – System Requirements', query: 'type:systemrequirement', span: 3 },
      { id: 'c5', kind: 'table', title: 'Requirements without verifying Test Case', query: 'type:systemrequirement AND NOT backlinkedWorkItems:verifies=*', span: 3 },
    ] },
    { ...base, id: 'test-status', space: 'Testing', title: 'Test Status Report', widgets: [
      { id: 't1', kind: 'testruns', title: 'Test Runs', span: 3 },
      { id: 't2', kind: 'table', title: 'Issues found by testing', query: 'type:issue AND linkedWorkItems:triggered_by=*', span: 3 },
    ] },
    { ...base, id: 'release', space: 'Planning', title: 'Release 1.0 Readiness', widgets: [
      { id: 'r1', kind: 'plan', title: 'Release 1.0 – SOP', plan: 'r1' },
      { id: 'r2', kind: 'riskmatrix', title: 'Risk Matrix (Severity × Occurrence)' },
      { id: 'r3', kind: 'bar', title: 'Work Items by Status', query: 'plannedIn.id:(r1 OR sprint-23 OR sprint-24 OR sprint-25 OR sprint-26)', field: 'status' },
      { id: 'r4', kind: 'table', title: 'Open Blocker / Critical Items', query: 'severity:(blocker OR critical) AND NOT status:(done OR verified OR rejected)', span: 3 },
    ] },
    { ...base, id: 'risk-overview', space: 'Risks', title: 'Risk Overview', widgets: [
      { id: 'k1', kind: 'riskmatrix', title: 'Risk Matrix' },
      { id: 'k2', kind: 'bar', title: 'Risks by Status', query: 'type:risk', field: 'status' },
      { id: 'k3', kind: 'table', title: 'Risks (sorted by RPN)', query: 'type:risk', span: 3 },
    ] },
    { ...base, id: 'sysreq-systc-coverage', space: 'Requirements', title: 'System Requirement System Test Case Coverage', widgets: [], tmpl: { kind: 'coverage', src: 'systemrequirement', tgt: 'systemtestcase', via: 'verifies' } },
    { ...base, id: 'srs-approval', space: 'Requirements', title: 'System Requirement Specification Approval Status', widgets: [], tmpl: { kind: 'approval', spec: 'system' } },
    { ...base, id: 'sysreq-stats', space: 'Requirements', title: 'System Requirement Statistics', widgets: [], tmpl: { kind: 'stats', type: 'systemrequirement' } },
    { ...base, id: 'swreq-swtc-coverage', space: 'Design', title: 'Software Requirement Software Test Case Coverage', widgets: [], tmpl: { kind: 'coverage', src: 'softwarerequirement', tgt: 'softwaretestcase', via: 'verifies' } },
    { ...base, id: 'swrs-approval', space: 'Design', title: 'Software Requirement Specification Approval Status', widgets: [], tmpl: { kind: 'approval', spec: 'software' } },
    { ...base, id: 'swreq-stats', space: 'Design', title: 'Software Requirement Statistics', widgets: [], tmpl: { kind: 'stats', type: 'softwarerequirement' } },
    { ...base, id: 'sysreq-swreq-coverage', space: 'Design', title: 'System Requirement Software Requirement Coverage', widgets: [], tmpl: { kind: 'coverage', src: 'systemrequirement', tgt: 'softwarerequirement', via: 'refines' } },
    { ...base, id: 'sprint-board', space: 'Planning', title: 'Sprint 25 Board', widgets: [{ id: 'kb', kind: 'kanban', title: 'Sprint 25 – Kanban', plan: 'sprint-25', span: 3 }] },
    { ...base, id: 'process', space: '_default', kind: 'info', title: 'Process Description – V-Model', widgets: [
      { id: 'i1', kind: 'text', title: 'Overview', span: 3, text: 'The Drive Pilot project follows the V-Model of ISO 26262 and Automotive SPICE. <b>System requirements</b> (SYS.2) are refined into <b>software requirements</b> (SWE.1). Every requirement must be verified by at least one test case (SYS.5 / SWE.6). Safety-related requirements carry an <b>ASIL</b> classification and are assessed in the DFMEA.' },
      { id: 'i2', kind: 'text', title: 'Review and approval', text: 'Requirements are created as <i>Draft</i>, reviewed in the LiveDoc with comments, then moved to <i>Reviewed</i>. Approval requires an electronic signature and the approval of the functional safety manager.' },
      { id: 'i3', kind: 'text', title: 'Change management', text: 'Changes to approved requirements are requested through <b>Change Requests</b>. Linked items become <i>suspect</i> and must be reviewed by their owners.' },
      { id: 'i4', kind: 'text', title: 'Baselines', text: 'A baseline is created at every milestone (SRR, PDR, design freeze, SOP) and collections bundle the document revisions that form a release.' },
    ] },
  ]
  const out: Record<string, Page> = {}
  pages.forEach(p => { out[p.id] = p })
  return out
}

function buildPlans(): Record<string, Plan> {
  const p: Plan[] = [
    { id: 'r1', project: 'drivepilot', name: 'Release 1.0 – SOP', template: 'release', start: '2026-09-01', due: '2027-03-31', status: 'inprogress', color: '#007993', description: 'Start of production release for the first vehicle programme.', items: ['DP-501', 'DP-502', 'DP-504', 'DP-101', 'DP-102', 'DP-103', 'DP-105', 'DP-106', 'DP-107', 'DP-109', 'DP-110', 'DP-111', 'DP-117', 'DP-118', 'DP-121'] },
    { id: 'r11', project: 'drivepilot', name: 'Release 1.1 – Euro NCAP 2026', template: 'release', start: '2027-04-01', due: '2027-09-30', status: 'notstarted', color: '#6B5BD2', description: 'Over-the-air update with Euro NCAP 2026 pedestrian and cyclist AEB.', items: ['DP-503', 'DP-112', 'DP-113', 'DP-116', 'DP-122', 'DP-702'] },
    { id: 'sprint-23', project: 'drivepilot', name: 'Sprint 23', parent: 'r1', template: 'iteration', start: '2026-11-03', due: '2026-11-14', status: 'done', color: '#7F8C8D', description: 'Radar integration and controller implementation.', items: ['DP-601', 'DP-603'], capacity: 80 },
    { id: 'sprint-24', project: 'drivepilot', name: 'Sprint 24', parent: 'r1', template: 'iteration', start: '2026-11-17', due: '2026-11-28', status: 'done', color: '#7F8C8D', description: 'LKA limiter and HIL bench.', items: ['DP-606', 'DP-608', 'DP-804'], capacity: 80 },
    { id: 'sprint-25', project: 'drivepilot', name: 'Sprint 25', parent: 'r1', template: 'iteration', start: '2026-12-01', due: '2026-12-12', status: 'inprogress', color: '#00A3A8', description: 'AEB robustness, ACC calibration and defect fixing.', items: ['DP-602', 'DP-604', 'DP-605', 'DP-610', 'DP-801', 'DP-802', 'DP-803', 'DP-805'], capacity: 96 },
    { id: 'sprint-26', project: 'drivepilot', name: 'Sprint 26', parent: 'r1', template: 'iteration', start: '2026-12-15', due: '2026-12-26', status: 'notstarted', color: '#B8A92E', description: 'Security and HMI warning priorities.', items: ['DP-607', 'DP-609', 'DP-806'], capacity: 64 },
  ]
  const out: Record<string, Plan> = {}
  p.forEach(x => { out[x.id] = x })
  return out
}

function rec(tc: string, result: TestRecord['result'], by?: string, date?: string, extra: Partial<TestRecord> = {}): TestRecord {
  return { tc, result, by, date: date ? D(date) : undefined, ...extra }
}
function buildRuns(): Record<string, TestRun> {
  const runs: TestRun[] = [
    { id: 'DP-SYS-1208', project: 'drivepilot', title: 'System Qualification – Build 1.0.0-rc3', type: 'manual', status: 'inProgress', template: 'Manual System Test', created: D('2026-12-03'), author: 'dchen', plan: 'sprint-25', build: 'drivepilot-main #1207', params: { 'Vehicle Variant': 'Sedan', Market: 'EU' }, comments: [], query: 'type:systemtestcase AND NOT status:draft',
      records: [
        rec('DP-301', 'failed', 'dchen', '2026-12-04', { comment: 'Overshoot of 4 km/h on 7 % downhill.', defect: 'DP-801', signed: true, steps: [{ verdict: 'passed', actual: 'Set speed 80 km/h shown' }, { verdict: 'passed', actual: '85 km/h' }, { verdict: 'passed', actual: '100 km/h' }, { verdict: 'failed', actual: 'Downhill: 104 km/h with set speed 100' }], duration: 34 }),
        rec('DP-302', 'passed', 'dchen', '2026-12-04', { signed: true, duration: 12 }), rec('DP-303', 'passed', 'dchen', '2026-12-04', { signed: true, duration: 41 }),
        rec('DP-304', 'failed', 'dchen', '2026-12-05', { comment: 'Resume took 3.8 s.', defect: 'DP-805', signed: true, duration: 22 }),
        rec('DP-305', 'passed', 'dchen', '2026-12-05', { signed: true, duration: 18 }), rec('DP-306', 'passed', 'dchen', '2026-12-08', { signed: true, duration: 25 }),
        rec('DP-307', 'blocked', 'dchen', '2026-12-08', { comment: 'Blocked – acceptance criterion outdated (suspect link to DP-107).', duration: 5 }),
        rec('DP-308', 'notrun'), rec('DP-309', 'failed', 'dchen', '2026-12-08', { comment: 'Late warning in rain/night.', defect: 'DP-802', signed: true, duration: 28 }),
        rec('DP-310', 'notrun'), rec('DP-311', 'notrun'), rec('DP-312', 'passed', 'dchen', '2026-12-08', { signed: true, duration: 9 }), rec('DP-313', 'notrun'),
      ] },
    { id: 'DP-SYS-1120', project: 'drivepilot', title: 'System Qualification – Build 0.9.4', type: 'manual', status: 'verifiedFailed', template: 'Manual System Test', created: D('2026-11-18'), author: 'dchen', plan: 'sprint-24', build: 'drivepilot-main #1189', params: { 'Vehicle Variant': 'Sedan', Market: 'EU' }, comments: [],
      records: [rec('DP-301', 'passed', 'dchen', '2026-11-19', { signed: true }), rec('DP-302', 'passed', 'dchen', '2026-11-19', { signed: true }), rec('DP-303', 'passed', 'dchen', '2026-11-19', { signed: true }), rec('DP-305', 'passed', 'dchen', '2026-11-20', { signed: true }), rec('DP-306', 'passed', 'dchen', '2026-11-20', { signed: true }), rec('DP-307', 'failed', 'dchen', '2026-11-20', { defect: 'DP-803', signed: true }), rec('DP-308', 'passed', 'dchen', '2026-11-20', { signed: true }), rec('DP-309', 'passed', 'dchen', '2026-11-21', { signed: true }), rec('DP-310', 'passed', 'dchen', '2026-11-21', { signed: true }), rec('DP-312', 'failed', 'dchen', '2026-11-21', { defect: 'DP-804', signed: true })] },
    { id: 'DP-SIL-1208', project: 'drivepilot', title: 'SW SIL & Unit Tests – nightly #1208', type: 'automated', status: 'passed', template: 'Automated SIL (Jenkins)', created: D('2026-12-08'), author: 'mpark', build: 'drivepilot-main #1208', params: { Toolchain: 'GCC 13 / GoogleTest' }, comments: [],
      records: ['DP-351', 'DP-352', 'DP-353', 'DP-354', 'DP-355', 'DP-356', 'DP-357', 'DP-358', 'DP-381', 'DP-382', 'DP-383', 'DP-384'].map((t, i) => rec(t, 'passed', 'mpark', '2026-12-08', { comment: 'Imported from JUnit XML', duration: 2 + (i % 5) })) },
    { id: 'DP-HMI-KR', project: 'drivepilot', title: 'HMI Regression – Korean locale', type: 'manual', status: 'open', template: 'Regression', created: D('2026-12-08'), author: 'dchen', plan: 'sprint-26', params: { 'Vehicle Variant': 'SUV', Market: 'KR', Language: 'Korean' }, comments: [],
      records: [rec('DP-311', 'notrun'), rec('DP-312', 'notrun'), rec('DP-305', 'notrun')] },
  ]
  const out: Record<string, TestRun> = {}
  runs.forEach(r => { out[r.id] = r })
  return out
}

function buildHistory(items: Record<string, WorkItem>): HistEntry[] {
  const h: HistEntry[] = []
  let rev = 1000
  const list = Object.values(items).sort((a, b) => a.created.localeCompare(b.created))
  list.forEach(w => { h.push({ rev: rev++, date: w.created, user: w.author, target: w.id, kind: 'create', text: 'created ' + w.id, project: w.project }) })
  const ch = (target: string, user: string, date: string, field: string, from: string, to: string, kind: HistEntry['kind'] = 'change') =>
    h.push({ rev: rev++, date: D(date), user, target, kind, field, from, to, text: kind === 'workflow' ? `changed status from ${from} to ${to}` : `changed ${field}`, project: items[target]?.project || 'drivepilot' })
  ch('DP-101', 'elarsson', '2026-10-02', 'description', 'The system shall allow the driver to set a cruise speed between <b>30 km/h</b> and <b>160 km/h</b> in increments of 1 km/h (short press) and 10 km/h (long press).', items['DP-101'].description)
  ch('DP-101', 'srossi', '2026-10-12', 'status', 'reviewed', 'approved', 'workflow')
  ch('DP-104', 'elarsson', '2026-11-26', 'status', 'draft', 'reviewed', 'workflow')
  ch('DP-107', 'srossi', '2026-11-24', 'description', 'When the vehicle drifts towards a detected lane marking without an active turn indicator, the system shall apply a corrective steering torque of at most <b>2.5 Nm</b> until the vehicle is back in the lane centre.', items['DP-107'].description)
  ch('DP-107', 'elarsson', '2026-11-25', 'status', 'approved', 'reviewed', 'workflow')
  ch('DP-801', 'mpark', '2026-12-05', 'status', 'open', 'inprogress', 'workflow')
  ch('DP-801', 'mpark', '2026-12-08', 'status', 'inprogress', 'done', 'workflow')
  ch('DP-803', 'dchen', '2026-12-08', 'status', 'done', 'reopened', 'workflow')
  ch('DP-802', 'dchen', '2026-12-08', 'severity', 'major', 'critical')
  ch('DP-604', 'rpatel', '2026-12-07', 'remaining', '30', '22')
  h.push({ rev: rev++, date: D('2026-12-04'), user: 'srossi', target: 'srs', kind: 'sign', text: 'signed System Requirements Specification (Reviewed – functional safety)', project: 'drivepilot' })
  h.push({ rev: rev++, date: D('2026-12-08'), user: 'dchen', target: 'DP-SYS-1208', kind: 'run', text: 'executed DP-309 in DP-SYS-1208: Failed', project: 'drivepilot' })
  h.push({ rev: rev++, date: D('2026-12-08'), user: 'mpark', target: 'DP-SIL-1208', kind: 'run', text: 'imported 12 automated test results (JUnit) into DP-SIL-1208', project: 'drivepilot' })
  h.push({ rev: rev++, date: D('2026-12-09'), user: 'hbecker', target: 'DP-119', kind: 'comment', text: 'commented on DP-119', project: 'drivepilot' })
  return h.sort((a, b) => a.date.localeCompare(b.date)).map((e, i) => ({ ...e, rev: 1000 + i * 3 }))
}

function snapshot(items: Record<string, WorkItem>, links: Link[], docs: Record<string, Doc>, mutate: (s: Baseline['snapshot']) => void): Baseline['snapshot'] {
  const s: Baseline['snapshot'] = JSON.parse(JSON.stringify({ items, links, docs: Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, d.blocks])) }))
  mutate(s)
  return s
}

function buildBaselines(items: Record<string, WorkItem>, links: Link[], docs: Record<string, Doc>): Baseline[] {
  const srr = snapshot(items, links, docs, s => {
    ;['DP-124', 'DP-113', 'DP-116', 'DP-314', 'DP-806', 'DP-805', 'DP-802', 'DP-803', 'DP-610', 'DP-609', 'DP-607', 'DP-605', 'DP-604'].forEach(id => { delete s.items[id] })
    s.links = s.links.filter(l => s.items[l.from] && s.items[l.to])
    s.items['DP-101'].description = 'The system shall allow the driver to set a cruise speed between <b>30 km/h</b> and <b>160 km/h</b> in increments of 1 km/h (short press) and 10 km/h (long press).'
    s.items['DP-101'].status = 'reviewed'
    s.items['DP-107'].description = s.items['DP-107'].description.replace('3.0 Nm', '2.5 Nm'); s.items['DP-107'].status = 'approved'
    s.items['DP-104'].status = 'draft'; s.items['DP-105'].status = 'reviewed'; s.items['DP-121'].status = 'reviewed'
    s.items['DP-111'].title = 'Emergency braking'
    s.links.forEach(l => { l.suspect = false })
    s.docs['srs'] = s.docs['srs'].filter(b => !(b.kind === 'wi' && !s.items[b.wi]))
    s.docs['sts'] = s.docs['sts'].filter(b => !(b.kind === 'wi' && !s.items[b.wi]))
  })
  const s24 = snapshot(items, links, docs, s => {
    ;['DP-806', 'DP-805', 'DP-802'].forEach(id => { delete s.items[id] })
    s.links = s.links.filter(l => s.items[l.from] && s.items[l.to])
    s.items['DP-107'].description = s.items['DP-107'].description.replace('3.0 Nm', '2.5 Nm'); s.items['DP-107'].status = 'approved'
    s.items['DP-104'].status = 'draft'
    s.items['DP-119'].description = 'The HMI should show warnings quickly.'
    s.items['DP-801'].status = 'open'; s.items['DP-803'].status = 'done'
    s.links.forEach(l => { l.suspect = false })
  })
  return [
    { id: 'bl-srr', project: 'drivepilot', name: 'SRR – System Requirements Review', rev: 1180, date: D('2026-10-15'), author: 'amorgan', description: 'Baseline for the System Requirements Review with the OEM.', snapshot: srr },
    { id: 'bl-s24', project: 'drivepilot', name: 'Sprint 24 End', rev: 1310, date: D('2026-11-28'), author: 'amorgan', description: 'End of Sprint 24 – input for design freeze.', snapshot: s24 },
  ]
}

const COLLECTIONS: Collection[] = [
  { id: 'col-r1-freeze', project: 'drivepilot', name: 'R1.0 Design Freeze', status: 'open', description: 'Document revisions that form the R1.0 design freeze package for the OEM.', docs: [{ doc: 'srs', rev: 1310 }, { doc: 'swrs', rev: 1310 }, { doc: 'sts', rev: 1302 }, { doc: 'dfmea', rev: 1288 }, { doc: 'concept', rev: 1250 }], upstream: ['col-lib-2026-2'], created: D('2026-11-28'), author: 'amorgan' },
  { id: 'col-srr', project: 'drivepilot', name: 'SRR Package', status: 'closed', description: 'Documents reviewed in the System Requirements Review.', docs: [{ doc: 'srs', rev: 1180 }, { doc: 'concept', rev: 1150 }], upstream: [], created: D('2026-10-15'), author: 'amorgan' },
  { id: 'col-lib-2026-2', project: 'platform', name: 'ADAS Platform Library 2026.2', status: 'closed', description: 'Released platform library used by all ADAS programmes.', docs: [{ doc: 'lib-safety', rev: 990 }], upstream: [], created: D('2026-09-30'), author: 'elarsson' },
]

const BUILDS: Build[] = [
  { id: 'b1208', job: 'drivepilot-main', number: 1208, status: 'success', date: D('2026-12-08'), duration: '18 min', commit: 'a91f3c2', tests: { passed: 412, failed: 0, skipped: 6 }, run: 'DP-SIL-1208', trigger: 'Nightly' },
  { id: 'b1207', job: 'drivepilot-main', number: 1207, status: 'unstable', date: D('2026-12-03'), duration: '19 min', commit: '5c0d7e1', tests: { passed: 409, failed: 3, skipped: 6 }, trigger: 'Merge request !142' },
  { id: 'b1206', job: 'drivepilot-main', number: 1206, status: 'success', date: D('2026-12-02'), duration: '17 min', commit: 'e44b9a0', tests: { passed: 405, failed: 0, skipped: 6 }, trigger: 'Nightly' },
  { id: 'b1205', job: 'drivepilot-main', number: 1205, status: 'failed', date: D('2026-12-01'), duration: '4 min', commit: '77aa210', tests: { passed: 0, failed: 0, skipped: 0 }, trigger: 'Push by rpatel' },
  { id: 'b88', job: 'drivepilot-hil-aeb', number: 88, status: 'success', date: D('2026-12-05'), duration: '2 h 41 min', commit: '5c0d7e1', tests: { passed: 96, failed: 2, skipped: 0 }, trigger: 'Manual' },
]
const COMMITS: Commit[] = [
  { hash: 'a91f3c2', repo: 'gitlab: drivepilot/ecu-sw', author: 'mpark', date: D('2026-12-08'), message: 'DP-801: clamp downhill speed overshoot with feed-forward slope term', items: ['DP-801'], files: [{ path: 'src/acc/speed_controller.c', add: 42, del: 9 }, { path: 'test/acc/test_speed_controller.cpp', add: 31, del: 0 }] },
  { hash: '5c0d7e1', repo: 'gitlab: drivepilot/ecu-sw', author: 'rpatel', date: D('2026-12-03'), message: 'DP-610: low-sun detection based on exposure histogram', items: ['DP-610', 'DP-406'], files: [{ path: 'src/perception/camera_health.c', add: 118, del: 12 }] },
  { hash: 'e44b9a0', repo: 'gitlab: drivepilot/ecu-sw', author: 'mpark', date: D('2026-12-02'), message: 'DP-602: calibration table for time gaps 1.0–2.2 s', items: ['DP-602', 'DP-202'], files: [{ path: 'cal/acc_time_gap.a2l', add: 24, del: 24 }] },
  { hash: '77aa210', repo: 'gitlab: drivepilot/ecu-sw', author: 'rpatel', date: D('2026-12-01'), message: 'DP-604: add night pedestrian augmentation pipeline (WIP)', items: ['DP-604'], files: [{ path: 'ml/augment/night.py', add: 210, del: 0 }] },
  { hash: '3b19c44', repo: 'gitlab: drivepilot/ecu-sw', author: 'mpark', date: D('2026-11-27'), message: 'DP-606: steering torque rate limiter 5 Nm/s', items: ['DP-606', 'DP-206'], files: [{ path: 'src/lka/torque_limiter.c', add: 36, del: 4 }] },
  { hash: 'r4182', repo: 'svn: /drivepilot/calibration', author: 'dchen', date: D('2026-11-21'), message: 'DP-608: HIL bench configuration for AEB CCRs scenarios', items: ['DP-608'], files: [{ path: 'hil/aeb/ccrs_scenarios.xml', add: 380, del: 0 }] },
]
const MRS: MergeRequest[] = [
  { id: 142, title: 'DP-801 Fix downhill overshoot', status: 'merged', author: 'mpark', source: 'fix/DP-801-downhill', target: 'main', items: ['DP-801'], updated: D('2026-12-08') },
  { id: 145, title: 'DP-605 Radar/camera plausibility check', status: 'open', author: 'mpark', source: 'feature/DP-605-plausibility', target: 'main', items: ['DP-605', 'DP-401'], updated: D('2026-12-09') },
  { id: 146, title: 'DP-803 Damping for worn lane markings', status: 'open', author: 'rpatel', source: 'fix/DP-803-lka-oscillation', target: 'main', items: ['DP-803'], updated: D('2026-12-09') },
  { id: 139, title: 'DP-604 Night augmentation (superseded)', status: 'closed', author: 'rpatel', source: 'feature/DP-604-v1', target: 'main', items: ['DP-604'], updated: D('2026-11-30') },
]

function buildWork(): WorkRecord[] {
  const out: WorkRecord[] = []
  const add = (user: string, item: string, date: string, hours: number, comment: string) => out.push({ id: 'wr' + out.length, user, item, date, hours, comment })
  add('amorgan', 'DP-701', '2026-12-07', 2, 'Impact analysis for export markets'); add('amorgan', 'DP-703', '2026-12-07', 1.5, 'Regulation review')
  add('amorgan', 'DP-501', '2026-12-08', 3, 'Sprint planning'); add('amorgan', 'DP-607', '2026-12-08', 2, 'Warning priority workshop'); add('amorgan', 'DP-702', '2026-12-09', 2.5, 'Euro NCAP 2026 gap analysis')
  add('mpark', 'DP-801', '2026-12-07', 3, 'Root cause'); add('mpark', 'DP-602', '2026-12-08', 5, 'Proving ground calibration'); add('rpatel', 'DP-604', '2026-12-08', 6, 'Labelling QA')
  return out
}

const QUERIES: SavedQuery[] = [
  { id: 'q-mine', name: 'My open Work Items', query: 'assignee.id:$me AND NOT status:(done OR verified OR rejected OR approved)', shared: false },
  { id: 'q-uncovered', name: 'System Requirements without verification', query: 'type:systemrequirement AND NOT backlinkedWorkItems:verifies=*', shared: true },
  { id: 'q-asil', name: 'ASIL C/D requirements', query: 'type:(systemrequirement OR softwarerequirement) AND asil:(ASIL_C OR ASIL_D)', shared: true },
  { id: 'q-issues', name: 'Open issues (major and above)', query: 'type:issue AND severity:(blocker OR critical OR major) AND NOT status:(done OR verified OR rejected)', shared: true },
  { id: 'q-suspect', name: 'Items with suspect links', query: 'suspect:true', shared: true },
  { id: 'q-draft', name: 'Draft requirements', query: 'type:(systemrequirement OR softwarerequirement) AND status:draft', shared: true },
]

const FEATURES: Feature[] = [
  { id: 'base', name: 'Drive Pilot', kind: 'mandatory' },
  { id: 'acc', name: 'Adaptive Cruise Control', kind: 'mandatory', parent: 'base' },
  { id: 'stopgo', name: 'Stop & Go', kind: 'optional', parent: 'acc', requires: ['acc'] },
  { id: 'lka', name: 'Lane Keeping Assist', kind: 'optional', parent: 'base' },
  { id: 'aeb', name: 'Emergency Braking (vehicles)', kind: 'mandatory', parent: 'base' },
  { id: 'aebvru', name: 'Pedestrian & Cyclist AEB', kind: 'optional', parent: 'aeb', requires: ['aeb'] },
  { id: 'dms', name: 'Driver Monitoring', kind: 'optional', parent: 'base' },
  { id: 'ota', name: 'Over-the-air Update', kind: 'optional', parent: 'base' },
]
const VARIANTS: Variant[] = [
  { id: 'v-eu', name: 'Drive Pilot Comfort (EU)', market: 'EU', features: ['base', 'acc', 'stopgo', 'lka', 'aeb', 'aebvru', 'dms', 'ota'] },
  { id: 'v-kr', name: 'Drive Pilot Basic (KR)', market: 'KR', features: ['base', 'acc', 'lka', 'aeb'] },
  { id: 'v-us', name: 'Drive Pilot Premium (US)', market: 'US', features: ['base', 'acc', 'stopgo', 'lka', 'aeb', 'aebvru', 'ota'] },
]
const VARIANT_RULES: Record<string, string> = {
  'DP-104': 'stopgo', 'DP-106': 'lka', 'DP-107': 'lka', 'DP-108': 'lka', 'DP-109': 'lka', 'DP-112': 'aebvru', 'DP-113': 'aebvru', 'DP-115': 'dms', 'DP-116': 'dms', 'DP-122': 'ota',
}

export function createSeed(): DB {
  const items = buildItems()
  const links: Link[] = LINKS.map(([from, role, to]) => ({ from, role, to, suspect: (from === 'DP-307' && to === 'DP-107') || (from === 'DP-210' && to === 'DP-112') }))
  Object.values(items).forEach(w => {
    const pre = w.id.split('-')[0]
    w.project = pre === 'LIB' ? 'platform' : pre === 'BMS' ? 'bms' : pre === 'EVC' ? 'evcharger' : 'drivepilot'
  })
  const plans = buildPlans()
  Object.values(plans).forEach(p => p.items.forEach(id => { if (items[id] && !items[id].plannedIn.includes(p.id)) items[id].plannedIn.push(p.id) }))
  const docs = buildDocs()
  const history = buildHistory(items)
  const rev = history.length ? history[history.length - 1].rev + 3 : 1342
  const collections: Record<string, Collection> = {}
  COLLECTIONS.forEach(c => { collections[c.id] = c })
  return {
    version: DB_VERSION, rev, me: ME, users: USERS, projects: PROJECTS, items, links, docs, pages: buildPages(), plans, runs: buildRuns(),
    baselines: buildBaselines(items, links, docs), collections, builds: BUILDS, commits: COMMITS, mrs: MRS, history, work: buildWork(),
    queries: QUERIES, features: FEATURES, variants: VARIANTS, variantRules: VARIANT_RULES,
    counters: { DP: 900, LIB: 20, BMS: 10, EVC: 10 }, recent: [],
    settings: { copilot: true, mcp: true, rest: true, esign: true, view: 'Default', similarity: true, validation: 'INCOSE Guide to Writing Requirements' },
    integrations: { teamcenter: true, jira: true, ado: false, simulink: true, rhapsody: false, reqif: true, jenkins: true, gitlab: true, oslc: true, salesforce: false },
  }
}
