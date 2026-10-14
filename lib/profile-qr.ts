import qrcode from 'qrcode-generator';
export function profileQrSvg(url:string){const qr=qrcode(0,'M');qr.addData(url);qr.make();return qr.createSvgTag({cellSize:6,margin:24,scalable:true});}
