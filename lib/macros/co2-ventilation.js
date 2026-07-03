module.exports = async (co2Topic, switchTopic, hysteresis = 50, mode = 'nc') => {
    try {
        if (!co2Topic) throw new Error('co2Topic is required!');
        if (!switchTopic) throw new Error('switchTopic is required!');
        if (isNaN(hysteresis)) throw new Error('hysteresis must be a number');
        if (!mode) throw new Error('mode is required!');
        if (mode !== 'nc' && mode !== 'no') throw new Error('mode must be nc (normally closed) or no (normally open)');

        const scenario = global.scenario;

        await scenario.init();
        scenario.initThreshold('setpoint', { datatype: 'float' });
        const thTopic = scenario.getThresholdTopic('setpoint');
        const switchList = Array.isArray(switchTopic) ? switchTopic : [ switchTopic ];

        // nc (normally closed): relay true = open ventilation
        // no (normally open): relay false = open ventilation (de-energize to open)
        const openCmd  = mode === 'nc' ? 'true' : 'false';
        const closeCmd = mode === 'nc' ? 'false' : 'true';

        const proceed = (topic, targetValue, co2) => {
            let target = targetValue;
            const topicValue = scenario.get(topic);

            if (!target) return;

            target = +target;

            if (co2 >= target) {
                if (topicValue !== openCmd) scenario.set(topic, openCmd);
            } else if (co2 <= target - hysteresis) {
                if (topicValue !== closeCmd) scenario.set(topic, closeCmd);
            }
        };

        const check = () => {
            const co2 = +scenario.get(co2Topic);
            const target = scenario.getTarget('setpoint');

            switchList.forEach(t => proceed(t, target, co2));
        };

        scenario.message((topic) => {
            if ([ co2Topic, thTopic ].includes(topic)) {
                check();
            }
        });

        check();
    } catch (e) {
        console.error(e.message);
    }
};
