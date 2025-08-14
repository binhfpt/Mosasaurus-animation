import { useEffect, useRef } from "react";

export default function WormChain() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        const dpr = Math.max(1, window.devicePixelRatio || 1);

        // ================== Config ==================
        const SEG_LEN = 25;         // khoảng cách cố định giữa các joint (px)
        const SEG_COUNT = 25;       // số joint (0 = head, SEG_COUNT-1 = tail)
        const HEAD_SPEED = 240;     // px/giây (tốc độ đầu giun)
        const CONSTRAINT_PASSES = 3;// số vòng ràng buộc mỗi frame (mượt hơn)
        const JOINT_RADIUS = 4;
        const bankinh = [40, 50, 55, 60, 65, 60, 55, 50, 45, 40, 35, 30, 25, 23, 21, 19, 17, 15, 13, 10, 8, 6, 4, 2, 1];
        let maxLoop = 20;
        let totalLeng = 0;
        const joins = Array.from({ length: SEG_COUNT }, (_, i) => ({
            x: 420 - i * SEG_LEN,
            y: 240,
        }));
        let arms = [
            {
                baseIndex: 4,
                side: "left",
                joints: [
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },

                    { x: 0, y: 0 }

                ],
                lengths: [45, 45, 45, 45],
            },
            {
                baseIndex: 4,
                side: "right",
                joints: [
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },

                    { x: 0, y: 0 }
                ],
                lengths: [45, 45, 45, 45],
            },
            {
                baseIndex: 11,
                side: "left",
                joints: [
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },

                    { x: 0, y: 0 },

                ],
                lengths: [40, 30, 30],
            },
            {
                baseIndex: 11,
                side: "right",
                joints: [
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },

                    { x: 0, y: 0 },

                ],
                lengths: [40, 30, 30],
            }
        ];

        // Sau khi setup vị trí vai ban đầu
        arms.forEach(arm => {
            const base = joins[arm.baseIndex];
            arm.joints[0].x = base.x;
            arm.joints[0].y = base.y;
            arm.joints[0].baseX = base.x;
            arm.joints[0].baseY = base.y;
            for (let i = 1; i < arm.joints.length; i++) {
                arm.joints[i].x = arm.joints[i - 1].x - arm.lengths[i - 1];
                arm.joints[i].y = arm.joints[i - 1].y;
            }
            arm.fixedPos = {
                x: arm.joints[0].x + (Math.random() - 0.5) * 60,
                y: arm.joints[0].y + (Math.random() - 0.5) * 60
            };
        });




        // ================== State ===================
        const target = { x: 200, y: 180 }; // chuột
        // Khởi tạo joints thẳng hàng, cách đều SEG_LEN



        const joinsLeg = [{ x: 100, y: 100 }, { x: 200, y: 200 }];
        let joinsDot = [];
        // ================== Helpers =================
        function resize() {
            const cssW = canvas.clientWidth;
            const cssH = canvas.clientHeight;
            canvas.width = Math.floor(cssW * dpr);
            canvas.height = Math.floor(cssH * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // vẽ theo đơn vị CSS
        }
        resize();
        window.addEventListener("resize", resize);

        const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

        function normalizeFromPoints(a, b) {
            const dx = b.x - a.x, dy = b.y - a.y;
            const L = Math.hypot(dx, dy) || 1;
            return { x: dx / L, y: dy / L };
        }

        // Head đi về target với tốc độ cố định (clamp theo khoảng cách)
        function moveHeadTowardTarget(dt) {
            const head = joins[0];
            const dx = target.x - head.x;
            const dy = target.y - head.y;
            const d = Math.hypot(dx, dy);
            if (d < 1e-6) return;
            const maxStep = HEAD_SPEED * dt;
            const step = Math.min(maxStep, d);
            head.x += (dx / d) * step;
            head.y += (dy / d) * step;
        }

        // Ràng buộc khoảng cách: đặt B cách A đúng SEG_LEN (chỉ di chuyển B)
        function follow(A, B, length) {
            const dx = B.x - A.x;
            const dy = B.y - A.y;
            const L = Math.hypot(dx, dy);
            if (L < 1e-6) return; // tránh chia 0
            // muốn B nằm "sau" A đúng length theo hướng từ A->B hiện tại
            const ux = dx / L;
            const uy = dy / L;
            B.x = A.x + ux * length;
            B.y = A.y + uy * length;
        }






        // Vẽ
        function draw() {
            ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
            ctx.save();
            ctx.strokeStyle = "#cbbfbfff";
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            /// ve xuong song
            for (let i = 0; i < joins.length - 1; i++) {

                ctx.beginPath();

                ctx.moveTo(joins[i].x, joins[i].y);

                ctx.lineTo(joins[i + 1].x, joins[i + 1].y);

                ctx.stroke();

                // if (i === 5) {
                //     ctx.beginPath();
                //     ctx.moveTo(joins[i].x, joins[i].y);
                //     ctx.lineTo(joinsLeg[0].x, joinsLeg[0].y);
                //     ctx.stroke();
                //     ctx.beginPath();
                //     ctx.moveTo(joins[i].x, joins[i].y);
                //     ctx.lineTo(joinsLeg[1].x, joinsLeg[1].y);
                //     ctx.stroke();
                // }
            }
            // đường tron thân
            ctx.strokeStyle = "rgba(223, 248, 226, 1)";
            for (let i = 0; i < joins.length; i++) {
                ctx.beginPath();
                ctx.arc(joins[i].x, joins[i].y, bankinh[i], 0, Math.PI * 2, false);

                ctx.stroke();
            }


            for (let i = 0; i < joins.length; i++) {
                // Nếu là đốt cuối, hướng lấy từ đốt cuối -> đốt trước
                let dx, dy;
                if (i < joins.length - 1) {
                    dx = joins[i + 1].x - joins[i].x;
                    dy = joins[i + 1].y - joins[i].y;
                } else {
                    dx = joins[i].x - joins[i - 1].x;
                    dy = joins[i].y - joins[i - 1].y;
                }

                const L = Math.hypot(dx, dy) || 1;
                const ux = dx / L;
                const uy = dy / L;
                const r = bankinh[i];

                const leftX = joins[i].x - uy * r;
                const leftY = joins[i].y + ux * r;
                const rightX = joins[i].x + uy * r;
                const rightY = joins[i].y - ux * r;

                ctx.beginPath();
                ctx.arc(leftX, leftY, 3, 0, Math.PI * 2);
                ctx.fillStyle = "#69e047ff";
                ctx.fill();

                ctx.beginPath();
                ctx.arc(rightX, rightY, 3, 0, Math.PI * 2);
                ctx.fillStyle = "#69e047ff";
                ctx.fill();
            }

            for (let i = 0; i < joins.length - 1; i++) {
                // / noi cac dot
                ctx.beginPath();
                ctx.moveTo(joinsDot[i].leftX, joinsDot[i].leftY);
                ctx.lineTo(joinsDot[i + 1].leftX, joinsDot[i + 1].leftY)
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(joinsDot[i].rightX, joinsDot[i].rightY);
                ctx.lineTo(joinsDot[i + 1].rightX, joinsDot[i + 1].rightY)
                ctx.stroke();
            }

            arms.forEach(arm => {
                ctx.beginPath();
                ctx.moveTo(arm.joints[0].x, arm.joints[0].y);
                for (let i = 1; i < arm.joints.length; i++) {
                    ctx.lineTo(arm.joints[i].x, arm.joints[i].y);
                    ctx.fillStyle = "#69e047ff";
                    ctx.fill();
                }
                ctx.stroke();

                // Vẽ các khớp
                arm.joints.forEach(joint => {
                    ctx.beginPath();
                    ctx.arc(joint.x, joint.y, 3, 0, Math.PI * 2);
                    ctx.fillStyle = "#FFFFFF";
                    ctx.fill();
                    ctx.stroke();
                });
            });



            ctx.restore();

            //joins
            ctx.fillStyle = "#ffffffff";
            for (const j of joins) {
                ctx.beginPath();
                ctx.arc(j.x, j.y, JOINT_RADIUS, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        function updateJoinsDot() {
            joinsDot.length = 0;
            for (let i = 0; i < joins.length; i++) {
                let dx, dy;
                if (i < joins.length - 1) {
                    dx = joins[i + 1].x - joins[i].x;
                    dy = joins[i + 1].y - joins[i].y;
                } else {
                    dx = joins[i].x - joins[i - 1].x;
                    dy = joins[i].y - joins[i - 1].y;
                }
                const L = Math.hypot(dx, dy) || 1;
                const ux = dx / L;
                const uy = dy / L;
                const r = bankinh[i];

                const leftX = joins[i].x - uy * r;
                const leftY = joins[i].y + ux * r;
                const rightX = joins[i].x + uy * r;
                const rightY = joins[i].y - ux * r;

                joinsDot.push({ leftX, leftY, rightX, rightY });
            }
        }


        // ================== Input ===================
        function getMousePos(e) {
            const rect = canvas.getBoundingClientRect();
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
        function onMouseMove(e) {
            const m = getMousePos(e);
            target.x = m.x;
            target.y = m.y;
        }
        canvas.addEventListener("mousemove", onMouseMove);

        // ================== Loop ====================
        let raf = 0;
        let lastTime = performance.now();

        function step() {
            const now = performance.now();
            const dt = Math.min(0.033, (now - lastTime) / 1000); // clamp dt <= ~33ms
            lastTime = now;

            // 1) move head
            moveHeadTowardTarget(dt);

            // 2) apply distance constraints nhiều lần cho mượt
            for (let pass = 0; pass < CONSTRAINT_PASSES; pass++) {
                for (let i = 1; i < joins.length; i++) {
                    follow(joins[i - 1], joins[i], SEG_LEN);
                }
            }
            updateJoinsDot();
            arms.forEach(arm => {
                if (arm.side === "left") {
                    arm.joints[0].x = joinsDot[arm.baseIndex].leftX;
                    arm.joints[0].y = joinsDot[arm.baseIndex].leftY;
                } else {
                    arm.joints[0].x = joinsDot[arm.baseIndex].rightX;
                    arm.joints[0].y = joinsDot[arm.baseIndex].rightY;
                }

                for (let i = 1; i < arm.joints.length; i++) {
                    follow(arm.joints[i - 1], arm.joints[i], arm.lengths[i - 1]);
                }

            })

        }

        function loop() {
            step();
            draw();
            raf = requestAnimationFrame(loop);
        }
        loop();

        return () => {
            cancelAnimationFrame(raf);
            canvas.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("resize", resize);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{ width: "100%", height: "800px", background: "#4f8eecff" }}
        />
    );
}
