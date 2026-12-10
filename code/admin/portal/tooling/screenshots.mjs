import {execFileSync} from 'node:child_process';
execFileSync(process.platform==='win32'?'pnpm.cmd':'pnpm',['test:e2e'],{stdio:'inherit',shell:process.platform==='win32'});
