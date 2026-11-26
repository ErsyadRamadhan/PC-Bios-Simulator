
PROJECT: FULL INTERACTIVE PC BIOS + WINDOWS 10 INSTALLATION SIMULATOR

ROLE:
You are a Senior Full-Stack Engineer, Operating System Simulation Engineer, BIOS Specialist, Windows Installation Specialist, UI/UX Designer, and QA Engineer.

Your task is to build a highly realistic, fully interactive PC simulation website.

The simulation must recreate the complete experience of installing Windows 10 on a computer, starting from a powered-off PC, entering BIOS, configuring boot devices, booting from a USB installer, managing disk partitions, installing Windows, restarting, completing Windows OOBE, and finally entering the Windows 10 desktop.

IMPORTANT:
This is a browser-based simulation. Do not execute real disk operations or modify the host computer.

====================================================
01. USE ALL AVAILABLE AGENT SKILLS
====================================================

Before implementation:

- Inspect all available agent skills.
- Read every relevant skill.
- Use relevant frontend, UI design, architecture, testing, debugging, and browser automation skills.
- Inspect the existing repository.
- Understand existing framework and architecture.
- Reuse existing components when appropriate.
- Do not destroy existing project functionality.
- Create an implementation plan.
- Implement the complete application.

Do not stop at planning or generating mockups.

====================================================
02. VISUAL DESIGN
====================================================

BIOS VISUAL STYLE:

Recreate the classic Award BIOS / Phoenix BIOS experience.

- Classic blue background.
- White and light-gray panels.
- Black borders.
- Monospace typography.
- Pixel-perfect retro computer aesthetic.
- Compact information layout.
- Authentic BIOS selection highlights.
- Realistic POST text.

WINDOWS INSTALLER VISUAL STYLE:

Recreate Windows 10 installation screens.

- Authentic Windows 10 blue background.
- White installation dialogs.
- Segoe UI typography.
- Classic Windows Setup buttons.
- Realistic progress bars.
- Authentic spacing and alignment.

WINDOWS DESKTOP:

- Windows 10 desktop wallpaper.
- Taskbar.
- Start Menu.
- File Explorer.
- Control Panel.
- Settings.
- System dialogs.

Do not mix modern dashboard aesthetics with the classic operating system interface.

====================================================
03. PC HARDWARE CONFIGURATION
====================================================

Default virtual hardware:

Motherboard: ASUS P8H61-M LX
BIOS: Award BIOS v6.00PG
CPU: Intel Core i7-3770
RAM: 16 GB DDR3
GPU: NVIDIA GeForce GTX 1070
SSD: Samsung 870 EVO 500 GB
USB: Kingston DataTraveler 16 GB
Optical Drive: DVD-RW
Network: Realtek Ethernet Controller

Build a centralized hardware configuration system.

Every hardware component must affect the simulation.

Allow users to:
- Attach/detach virtual USB devices.
- Attach/detach virtual SSD.
- Change RAM capacity.
- Change CPU.
- Change boot order.
- Change firmware boot mode.
- View detected hardware.

====================================================
04. POWER ON AND BIOS POST
====================================================

Create a realistic power-on sequence.

States:
OFF
POWERING_ON
BIOS_POST
BIOS_SETUP
BOOT_MENU
DEVICE_DETECTION

Simulate:

- Monitor power-on.
- BIOS initialization.
- CPU detection.
- RAM testing.
- SATA detection.
- USB detection.
- Keyboard detection.
- Hardware initialization.

Display realistic POST messages.

Keyboard:
DEL = BIOS Setup
F8 = Boot Menu
F11 = Boot Menu
ESC = Continue

====================================================
05. COMPLETE BIOS SETUP
====================================================

Implement interactive BIOS menus.

MAIN:
- System Date.
- System Time.
- BIOS Version.
- CPU Information.
- Installed Memory.
- SATA Devices.

ADVANCED:
- CPU Configuration.
- Virtualization.
- Hyper-Threading.
- USB Configuration.
- SATA Configuration.
- ACPI Configuration.
- Onboard Devices.

POWER:
- CPU Temperature.
- Motherboard Temperature.
- CPU Fan Speed.
- System Fan Speed.
- Power Management.

BOOT:
- Boot Device Priority.
- Hard Disk Drives.
- USB Boot.
- CD-ROM Boot.
- Network Boot.
- UEFI / Legacy Mode.
- Boot Option #1, #2, #3.

SECURITY:
- Supervisor Password.
- User Password.
- Password on Boot.

EXIT:
- Save Changes and Exit.
- Discard Changes.
- Load Defaults.

All settings must be functional.

====================================================
06. USB BOOTABLE INSTALLER
====================================================

Create a virtual bootable USB.

Device:
Kingston DataTraveler 16 GB

Contents:
Windows 10 Installation Media
Windows 10 Pro 64-bit

The USB must be detected in BIOS.

Users can:
- Select USB from Boot Menu.
- Set USB as first boot device.
- Boot from USB.
- Return to BIOS.
- Remove USB.

If USB is unavailable, Windows Setup must not launch.

====================================================
07. WINDOWS 10 INSTALLATION MEDIA
====================================================

After USB boot, display:

Windows Setup

Language to install:
English (United States)

Time and currency format:
English (United States)

Keyboard or input method:
US

Allow users to change these values.

Buttons:
- Next
- Install now
- Repair your computer

Create realistic loading transitions.

====================================================
08. WINDOWS ACTIVATION
====================================================

Display:

Activate Windows

Options:
- Enter a product key.
- I don't have a product key.

Allow users to continue without a key.

Windows editions:
- Windows 10 Home
- Windows 10 Home N
- Windows 10 Pro
- Windows 10 Pro N
- Windows 10 Education
- Windows 10 Enterprise

The selected edition must be reflected in the final installed operating system.

====================================================
09. LICENSE AND INSTALLATION TYPE
====================================================

Show license agreement.

Require acceptance before continuing.

Installation choices:

UPGRADE:
Keep files, settings, and applications.

CUSTOM:
Install Windows only (advanced).

Support both UI flows, with Custom as the main clean-install workflow.

====================================================
10. FULL DISK PARTITION MANAGEMENT
====================================================

THIS IS ONE OF THE MOST IMPORTANT FEATURES.

Recreate the actual Windows 10 Setup disk selection and partition management interface.

The screen must resemble:

Where do you want to install Windows?

Name:
Windows Setup - Disk Partition Selection

Display a disk and partition table with columns:

- Name
- Total Size
- Free Space
- Type

Example:

Disk 0 Unallocated Space | 465.8 GB | 465.8 GB | Unallocated

Or:

Disk 0 Partition 1 | 100 MB | 70 MB | System
Disk 0 Partition 2 | 16 MB | 16 MB | MSR (Reserved)
Disk 0 Partition 3 | 464.7 GB | 420 GB | Primary
Disk 0 Partition 4 | 990 MB | 990 MB | Recovery

Support multiple disks:

Disk 0: Samsung 870 EVO 500 GB
Disk 1: Seagate HDD 1 TB
Disk 2: Kingston USB 16 GB

The USB installer must be displayed separately and must not accidentally become the Windows installation target unless explicitly supported.

----------------------------------------------------
10A. PARTITION OPERATIONS
----------------------------------------------------

Implement these buttons:

- Refresh
- Delete
- Format
- New
- Extend
- Load Driver
- Next

Every operation must actually modify virtual disk state.

NEW:

When clicking New:
- Display a size input.
- Allow the user to enter partition size in MB.
- Validate available unallocated capacity.
- Create the partition.
- Update remaining unallocated space.
- Display the new partition.

DELETE:

- Ask for confirmation.
- Delete the selected partition.
- Convert its capacity to unallocated space.
- Update disk layout.

FORMAT:

- Ask for confirmation.
- Allow NTFS formatting.
- Clear virtual file contents.
- Preserve partition capacity.
- Update filesystem information.

EXTEND:

- Allow extending the selected partition.
- Validate available adjacent unallocated space.
- Update partition capacity.

REFRESH:

- Re-render disk information from the virtual disk state.

LOAD DRIVER:

- Simulate loading storage controller drivers.
- Allow previously unavailable virtual disks to become detected.

----------------------------------------------------
10B. AUTOMATIC SYSTEM PARTITION CREATION
----------------------------------------------------

Support both firmware modes:

UEFI + GPT
LEGACY BIOS + MBR

When installing Windows into unallocated space, automatically create appropriate system partitions.

UEFI + GPT example:

1. EFI System Partition
   100 MB
   FAT32
   Type: System

2. Microsoft Reserved Partition
   16 MB
   Type: MSR

3. Windows Primary Partition
   Remaining available capacity
   NTFS
   Type: Primary

4. Recovery Partition
   Approximately 500-1000 MB
   Type: Recovery

LEGACY BIOS + MBR example:

1. System Reserved
   Approximately 500 MB
   NTFS
   Type: System

2. Windows Primary
   Remaining capacity
   NTFS
   Type: Primary

Partition sizing must be internally consistent.

Do not create partitions exceeding available capacity.

Allow advanced users to create partitions manually.

----------------------------------------------------
10C. PARTITION VALIDATION
----------------------------------------------------

Implement real simulation logic for:

- Insufficient disk capacity.
- Invalid partition size.
- Unsupported partition style.
- GPT with UEFI.
- MBR with Legacy BIOS.
- System partition missing.
- Unformatted partition.
- Unsupported filesystem.
- Partition too small.
- Disk not detected.
- Write protection.
- Invalid installation target.

Display contextual Windows Setup error messages.

Examples:

Windows cannot be installed to this disk.

The selected disk has an MBR partition table.
On EFI systems, Windows can only be installed to GPT disks.

Windows cannot be installed to this partition.

Windows needs at least the required available disk space.

The selected partition is not formatted as NTFS.

Do not show random errors. Each message must be caused by actual virtual disk conditions.

----------------------------------------------------
10D. MULTIPLE DISK MANAGEMENT
----------------------------------------------------

Users must be able to:

- Select Disk 0.
- Select Disk 1.
- Install Windows on a chosen disk.
- Delete partitions from another disk.
- Format secondary drives.
- Create data partitions.
- Inspect disk capacity.
- Inspect partition layout.

Only the selected installation target should receive the Windows installation.

Do not automatically format every disk.

----------------------------------------------------
10E. DISK INFORMATION
----------------------------------------------------

Build a virtual disk engine.

Each disk must store:

- Disk ID.
- Model.
- Capacity.
- Partition table type.
- Partition list.
- Filesystem.
- Used space.
- Free space.
- Partition type.
- Bootable status.
- Installation status.

Use a single source of truth for all disk operations.

Persist disk configuration using IndexedDB or localStorage.

====================================================
11. WINDOWS FILE INSTALLATION
====================================================

After choosing the target partition, begin installation.

Show:

Installing Windows

Stages:

1. Copying Windows files.
2. Getting files ready for installation.
3. Installing features.
4. Installing updates.
5. Finishing up.

Every stage has an independent progress indicator.

Display percentages and realistic timing.

When complete:

Windows needs to restart to continue.

Restart now.

====================================================
12. POST-INSTALLATION RESTART
====================================================

Restart the virtual PC.

Perform:
- Power transition.
- BIOS POST.
- Hardware detection.
- Storage detection.
- Windows Boot Manager detection.
- Boot from installed SSD.

Do not automatically restart into USB installation.

If the USB is still connected:
- Display the boot-from-USB prompt when applicable.
- Allow the user to choose whether to boot from USB.
- Otherwise continue from the installed SSD.

====================================================
13. WINDOWS FIRST BOOT
====================================================

Display:

Getting devices ready.
Getting ready.
Preparing devices.
Preparing Windows.
Applying system settings.

Show Windows logo and loading animation.

Simulate realistic first boot.

====================================================
14. WINDOWS 10 OOBE
====================================================

Create complete initial setup.

Screens:

1. Region Selection.
2. Keyboard Layout.
3. Second Keyboard Layout.
4. Network Connection.
5. Microsoft Account / Local Account.
6. Username.
7. Password.
8. Privacy Settings.
9. Finalizing Setup.

Allow the user to configure each screen.

Privacy options:
- Location.
- Find My Device.
- Diagnostic Data.
- Tailored Experiences.
- Advertising ID.
- Speech Recognition.

Persist user selections.

====================================================
15. WINDOWS 10 LOGIN
====================================================

Create Windows login screen.

Display:
- User avatar.
- Username.
- Password field.
- Sign-in button.
- Power options.

Validate password if one was configured.

====================================================
16. WINDOWS 10 DESKTOP
====================================================

Build a functional simulated Windows 10 desktop.

Include:

- Start Menu.
- Taskbar.
- Search.
- File Explorer.
- This PC.
- Recycle Bin.
- Microsoft Edge placeholder.
- Settings.
- Control Panel.
- Device Manager.
- Task Manager.
- System Information.
- Disk Management.
- Shutdown.
- Restart.

File Explorer must reflect the virtual disk partition layout.

Example:

C: Windows
D: Data
E: DVD Drive

Disk Management must display the actual virtual partition layout.

Task Manager must show simulated CPU and memory usage.

System Information must show the selected hardware and installed Windows edition.

====================================================
17. STATE MACHINE
====================================================

Build a centralized simulation engine.

States:

OFF
POWERING_ON
BIOS_POST
BIOS_SETUP
BOOT_MENU
USB_BOOT
WINDOWS_SETUP
ACTIVATION
EDITION_SELECTION
LICENSE
INSTALLATION_TYPE
DISK_SELECTION
PARTITION_MANAGEMENT
INSTALLATION
INSTALL_RESTART
POST_INSTALL_BOOT
WINDOWS_FIRST_BOOT
OOBE_REGION
OOBE_KEYBOARD
OOBE_NETWORK
OOBE_ACCOUNT
OOBE_PRIVACY
OOBE_FINALIZATION
WINDOWS_LOGIN
WINDOWS_DESKTOP
SHUTDOWN
ERROR_RECOVERY

Every transition must be validated.

No arbitrary jumps between stages.

====================================================
18. DATA PERSISTENCE
====================================================

Persist:

- BIOS configuration.
- CMOS values.
- Hardware configuration.
- Disk partitions.
- Installation progress.
- Windows edition.
- Product activation state.
- User account.
- OOBE selections.
- Boot configuration.

After refreshing the browser, restore the correct simulation state.

Support a complete Reset PC operation.

====================================================
19. QUALITY ASSURANCE
====================================================

Test the complete installation workflow.

BIOS:
- Power on.
- POST.
- DEL.
- BIOS configuration.
- F10 save.
- Boot priority.

USB:
- USB detection.
- USB boot.
- Missing USB.
- Boot menu.

DISK:
- Create partition.
- Delete partition.
- Format partition.
- Extend partition.
- Multiple disks.
- GPT.
- MBR.
- UEFI.
- Legacy.
- Invalid disk.
- Insufficient space.

INSTALLATION:
- Select edition.
- Accept license.
- Select Custom.
- Choose partition.
- Copy files.
- Restart.
- Continue installation.

WINDOWS:
- First boot.
- OOBE.
- Account creation.
- Login.
- Desktop.
- File Explorer.
- Disk Management.
- Restart.
- Shutdown.

Test edge cases and refresh persistence.

Use browser automation if available.

Fix all errors before declaring completion.

====================================================
20. FINAL EXPECTATION
====================================================

The final experience must reproduce the complete PC installation lifecycle:

POWER ON
    ↓
AWARD BIOS POST
    ↓
BIOS SETUP
    ↓
BOOT FROM USB
    ↓
WINDOWS 10 SETUP
    ↓
PRODUCT KEY
    ↓
WINDOWS EDITION
    ↓
LICENSE AGREEMENT
    ↓
CUSTOM INSTALLATION
    ↓
DISK PARTITION MANAGEMENT
    ↓
CREATE / DELETE / FORMAT / EXTEND
    ↓
SELECT INSTALLATION PARTITION
    ↓
INSTALL WINDOWS
    ↓
RESTART
    ↓
BIOS POST
    ↓
WINDOWS BOOT MANAGER
    ↓
FIRST WINDOWS BOOT
    ↓
OOBE
    ↓
LOGIN
    ↓
WINDOWS 10 DESKTOP

The disk partition management must be a fully functional subsystem, not a visual mockup.

The entire project must be implemented as a website.

Do not modify the real computer, its physical disks, or its actual boot configuration.

Do not stop at the first working screen.

Analyze, implement, test, debug, and complete the entire simulation.
