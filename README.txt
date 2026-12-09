GODKILLER — Stage 11 test deployment

Install the godkiller-automation folder under Foundry Data/modules, then restart the server and enable the module in Manage Modules. On managed hosting use the host-supported custom module upload method. No hosted manifest is provided.
Reload the GM client. Do not run the old initializer or cleansing patch.
Check: console.log(await GodkillerStage10.export());
Download: await GodkillerDownload("GodkillerStage11_Startup.txt");
TransformationMacro.txt is the separate existing GM macro, not auto-executed.
Cleansing: await GodkillerStage10.cleanse(await fromUuid("Actor.bUo3V7E0sj3GJ2UN"));
Disable module and reload to remove runtime hooks. Persistent effects are not removed.
Test-only: exact Warmor weapon and Palmor/synthetic NPC targets. GM client only; player workflows not routed. No automatic item creation or actor resets. Pending death candidates remain in memory. Native critical settings must match tested configuration. Zero HP Life Rend skips reduction; single-target critical threshold only. ChatMessage issue unresolved.
