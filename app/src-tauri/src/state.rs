//! 共享状态:M1 设置;M2 命中区域;M3 输入服务;M4 持久化。

use crate::settings::Settings;
use crate::windowctl::HitRegion;
use std::sync::Mutex;

pub struct SharedState {
    pub settings: Mutex<Settings>,
}

impl SharedState {
    pub fn new(settings: Settings) -> Self {
        Self {
            settings: Mutex::new(settings),
        }
    }
}

#[derive(Default)]
pub struct HitRegionsState {
    pub regions: Mutex<Vec<HitRegion>>,
}
